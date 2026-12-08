"""Atomic persistent state store and task state machine for ImmersiveMart."""
from __future__ import annotations

import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from engineering.harness.models import TaskRecord, TaskState, VALID_TRANSITIONS


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def atomic_write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, indent=2, sort_keys=False)
            fh.write("\n")
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def append_jsonl(path: Path, record: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    line = json.dumps(record, ensure_ascii=False) + "\n"
    with open(path, "a", encoding="utf-8") as fh:
        fh.write(line)
        fh.flush()
        os.fsync(fh.fileno())


class MissionStateStore:
    def __init__(self, repo_root: Path | None = None) -> None:
        self.repo_root = (repo_root or Path(__file__).resolve().parents[2]).resolve()
        self.mission_dir = self.repo_root / ".mission"
        self.state_path = self.mission_dir / "state.json"
        self.tasks_path = self.mission_dir / "tasks.json"
        self.events_path = self.mission_dir / "events.jsonl"
        self.checkpoints_dir = self.mission_dir / "checkpoints"

    def init_mission(self, tasks: list[TaskRecord], overwrite: bool = False) -> dict[str, Any]:
        self.mission_dir.mkdir(parents=True, exist_ok=True)
        self.checkpoints_dir.mkdir(parents=True, exist_ok=True)
        if self.state_path.exists() and self.tasks_path.exists() and not overwrite:
            return self.load_state()

        now = utc_now_iso()
        for task in tasks:
            task.updated_at = now
            if not task.dependencies and task.status == TaskState.PENDING.value:
                task.status = TaskState.READY.value

        self.save_tasks(tasks)
        state = self._build_state_snapshot(
            existing={
                "project_id": "immersive-mart",
                "mission_status": "IN_PROGRESS",
                "current_phase": 0,
                "active_task": None,
                "last_successful_checkpoint": None,
                "last_verified_git_revision": None,
                "last_known_build_status": "NOT_RUN",
                "test_results": {},
                "next_execution_time": None,
                "last_failure_reason": None,
                "auto_continue": True,
                "created_at": now,
                "updated_at": now,
            },
            tasks=tasks,
        )
        atomic_write_json(self.state_path, state)
        self.log_event(
            {
                "event": "mission_initialized",
                "timestamp": now,
                "task_count": len(tasks),
            }
        )
        return state

    def load_state(self) -> dict[str, Any]:
        if not self.state_path.exists():
            raise FileNotFoundError(f"Mission state not found at {self.state_path}")
        return json.loads(self.state_path.read_text(encoding="utf-8"))

    def save_state(self, state: dict[str, Any]) -> None:
        state["updated_at"] = utc_now_iso()
        atomic_write_json(self.state_path, state)

    def load_tasks(self) -> list[TaskRecord]:
        if not self.tasks_path.exists():
            return []
        raw = json.loads(self.tasks_path.read_text(encoding="utf-8"))
        return [TaskRecord.from_dict(item) for item in raw.get("tasks", [])]

    def save_tasks(self, tasks: list[TaskRecord]) -> None:
        payload = {
            "project_id": "immersive-mart",
            "updated_at": utc_now_iso(),
            "tasks": [t.to_dict() for t in tasks],
        }
        atomic_write_json(self.tasks_path, payload)

    def log_event(self, record: dict[str, Any]) -> None:
        record.setdefault("timestamp", utc_now_iso())
        append_jsonl(self.events_path, record)

    def promote_ready_tasks(self, tasks: list[TaskRecord]) -> list[str]:
        completed_ids = {t.task_id for t in tasks if t.status == TaskState.COMPLETED.value}
        promoted: list[str] = []
        now = utc_now_iso()
        for task in tasks:
            if task.status == TaskState.PENDING.value:
                if all(dep in completed_ids for dep in task.dependencies):
                    task.status = TaskState.READY.value
                    task.updated_at = now
                    promoted.append(task.task_id)
        return promoted

    def transition_task(
        self,
        task_id: str,
        new_state: TaskState,
        *,
        test_results: str | None = None,
        review_results: str | None = None,
        modified_files: list[str] | None = None,
        git_commit: str | None = None,
        failure_reason: str | None = None,
        next_retry_at: str | None = None,
        remaining_issues: list[str] | None = None,
        force: bool = False,
    ) -> TaskRecord:
        tasks = self.load_tasks()
        by_id = {t.task_id: t for t in tasks}
        if task_id not in by_id:
            raise KeyError(f"Unknown task_id: {task_id}")
        task = by_id[task_id]
        current = TaskState(task.status)
        if not force and new_state != current and new_state not in VALID_TRANSITIONS[current]:
            raise ValueError(
                f"Invalid transition for {task_id}: {current.value} -> {new_state.value}"
            )

        if new_state == TaskState.COMPLETED and current not in {TaskState.VERIFIED, TaskState.COMPLETED} and not force:
            raise ValueError(
                f"Task {task_id} must be VERIFIED before COMPLETED (current={current.value})"
            )

        task.status = new_state.value
        task.updated_at = utc_now_iso()
        if test_results is not None:
            task.test_results = test_results
        if review_results is not None:
            task.review_results = review_results
        if modified_files is not None:
            task.modified_files = sorted(set(task.modified_files + modified_files))
        if git_commit is not None:
            task.git_commit = git_commit
        if failure_reason is not None:
            task.last_failure_reason = failure_reason
        if next_retry_at is not None:
            task.next_retry_at = next_retry_at
        if remaining_issues is not None:
            task.remaining_issues = remaining_issues
        if new_state == TaskState.RETRY_SCHEDULED:
            task.retry_count += 1

        self.promote_ready_tasks(tasks)
        self.save_tasks(tasks)

        state = self.load_state()
        if new_state == TaskState.IN_PROGRESS:
            state["active_task"] = task_id
            state["current_phase"] = task.phase
        elif state.get("active_task") == task_id and new_state in {
            TaskState.COMPLETED,
            TaskState.BLOCKED,
            TaskState.FAILED,
            TaskState.RETRY_SCHEDULED,
        }:
            state["active_task"] = None

        if failure_reason is not None:
            state["last_failure_reason"] = failure_reason
        if next_retry_at is not None:
            state["next_execution_time"] = next_retry_at
        if git_commit is not None:
            state["last_verified_git_revision"] = git_commit

        state = self._build_state_snapshot(state, tasks)
        self.save_state(state)
        self.log_event(
            {
                "event": "task_transition",
                "task_id": task_id,
                "from": current.value,
                "to": new_state.value,
                "agent": task.agent,
                "git_commit": git_commit,
                "failure_reason": failure_reason,
            }
        )
        return task

    def select_next_task(self) -> TaskRecord | None:
        tasks = self.load_tasks()
        self.promote_ready_tasks(tasks)
        # Prioritize interrupted/rework/retry-ready tasks over fresh READY tasks
        priority_order = [
            TaskState.IN_PROGRESS.value,
            TaskState.REWORK.value,
            TaskState.RETRY_SCHEDULED.value,
            TaskState.READY.value,
        ]
        now_iso = utc_now_iso()
        for wanted in priority_order:
            for t in tasks:
                if t.status == wanted:
                    if wanted == TaskState.RETRY_SCHEDULED.value and t.next_retry_at and t.next_retry_at > now_iso:
                        continue
                    return t
        return None

    def _build_state_snapshot(
        self, existing: dict[str, Any], tasks: list[TaskRecord]
    ) -> dict[str, Any]:
        completed = [t.task_id for t in tasks if t.status == TaskState.COMPLETED.value]
        pending = [
            t.task_id
            for t in tasks
            if t.status in {TaskState.PENDING.value, TaskState.READY.value, TaskState.IN_PROGRESS.value, TaskState.IMPLEMENTED.value, TaskState.TESTING.value, TaskState.REVIEW.value, TaskState.REWORK.value, TaskState.VERIFIED.value, TaskState.RETRY_SCHEDULED.value}
        ]
        failed = [t.task_id for t in tasks if t.status == TaskState.FAILED.value]
        blocked = [t.task_id for t in tasks if t.status == TaskState.BLOCKED.value]
        assignments = {t.task_id: t.agent for t in tasks}
        deps = {t.task_id: t.dependencies for t in tasks}
        retries = {t.task_id: t.retry_count for t in tasks if t.retry_count > 0}

        existing.update(
            {
                "task_dependencies": deps,
                "completed_tasks": completed,
                "pending_tasks": pending,
                "failed_tasks": failed,
                "blocked_tasks": blocked,
                "agent_assignments": assignments,
                "retry_counts": retries,
                "remaining_work": len(pending) + len(blocked) + len(failed),
            }
        )
        if tasks and len(completed) == len(tasks):
            existing["mission_status"] = "COMPLETED"
            existing["auto_continue"] = False
            existing["active_task"] = None
        return existing
