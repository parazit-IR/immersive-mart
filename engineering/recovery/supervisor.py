#!/usr/bin/env python3
"""External autonomous recovery supervisor for ImmersiveMart.

Operates independently of model conversation memory using documented Antigravity CLI
(`agy usage --json` and `agy --print --mode auto --output-format json`).
Features:
- Exclusive file lock preventing duplicate supervisor processes
- Bounded execution sessions with timeout
- Quota inspection & 10-category failure classification
- Explicit Retry-After honoring + conservative exponential backoff with jitter
- Crash reconciliation without losing or duplicating verified work
- Graceful SIGINT/SIGTERM handling
- Automatic stop when .mission/state.json reaches COMPLETED
"""
from __future__ import annotations

import argparse
import fcntl
import json
import os
import signal
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from engineering.harness.checkpoints import create_checkpoint
from engineering.harness.models import TaskState
from engineering.harness.recovery import reconcile_mission
from engineering.harness.state_store import MissionStateStore, utc_now_iso
from engineering.recovery.classifier import analyze_failure


class SupervisorLockError(RuntimeError):
    """Raised when another supervisor instance already holds the lock."""


class FileLock:
    def __init__(self, lock_path: Path) -> None:
        self.lock_path = lock_path
        self._fd: int | None = None

    def acquire(self) -> None:
        self.lock_path.parent.mkdir(parents=True, exist_ok=True)
        self._fd = os.open(str(self.lock_path), os.O_CREAT | os.O_RDWR, 0o600)
        try:
            fcntl.flock(self._fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            os.ftruncate(self._fd, 0)
            os.write(self._fd, f"{os.getpid()}\n".encode("utf-8"))
        except BlockingIOError as exc:
            os.close(self._fd)
            self._fd = None
            raise SupervisorLockError(f"Supervisor lock already held: {self.lock_path}") from exc

    def release(self) -> None:
        if self._fd is not None:
            try:
                fcntl.flock(self._fd, fcntl.LOCK_UN)
            finally:
                os.close(self._fd)
                self._fd = None
            try:
                self.lock_path.unlink(missing_ok=True)
            except OSError:
                pass


class MissionSupervisor:
    def __init__(
        self,
        repo_root: Path = REPO_ROOT,
        *,
        max_retries_per_task: int = 5,
        session_timeout_seconds: int = 1800,
    ) -> None:
        self.repo_root = repo_root.resolve()
        self.store = MissionStateStore(self.repo_root)
        self.lock = FileLock(self.repo_root / ".mission" / "supervisor.lock")
        self.max_retries_per_task = max_retries_per_task
        self.session_timeout_seconds = session_timeout_seconds
        self._shutdown = False

    def request_shutdown(self, *_args: Any) -> None:
        self._shutdown = True

    def check_quota_cli(self) -> dict[str, Any]:
        """Query documented `agy usage --json` without polling storms."""
        try:
            proc = subprocess.run(
                ["agy", "usage", "--json"],
                cwd=str(self.repo_root),
                capture_output=True,
                text=True,
                timeout=20,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                return {"ok": True, "raw": json.loads(proc.stdout)}
            return {"ok": False, "exit_code": proc.returncode, "stderr": (proc.stderr or "")[:240]}
        except Exception as exc:
            return {"ok": False, "error": str(exc)[:240]}

    def build_resume_prompt(self, task_id: str, title: str, agent: str) -> str:
        return (
            f"Autonomous recovery resume for ImmersiveMart. "
            f"Load MISSION.md, AGENTS.md, .mission/state.json, and .mission/tasks.json. "
            f"Reconcile workspace without discarding uncommitted changes, then continue "
            f"task {task_id} ({title}) assigned to {agent} through verification and checkpointing."
        )

    def run_single_cycle(
        self,
        *,
        command_runner: Any | None = None,
        conversation_id: str | None = None,
    ) -> dict[str, Any]:
        reconcile = reconcile_mission(self.store)
        state = self.store.load_state()
        if state.get("mission_status") == "COMPLETED":
            self.store.log_event({"event": "supervisor_stop_mission_completed"})
            return {"action": "STOP_COMPLETED", "reconcile": reconcile}
        if state.get("mission_status") == "BLOCKED":
            return {"action": "STOP_BLOCKED", "reconcile": reconcile}

        task = self.store.select_next_task()
        if task is None:
            # Check if any task is waiting on a future retry window
            retry_times = [
                t.next_retry_at
                for t in self.store.load_tasks()
                if t.status == TaskState.RETRY_SCHEDULED.value and t.next_retry_at
            ]
            if retry_times:
                earliest = min(retry_times)
                return {"action": "WAIT_RETRY_WINDOW", "next_retry_at": earliest}
            return {"action": "NO_READY_TASKS", "reconcile": reconcile}

        if task.status in {TaskState.READY.value, TaskState.RETRY_SCHEDULED.value, TaskState.REWORK.value}:
            self.store.transition_task(task.task_id, TaskState.IN_PROGRESS)
            create_checkpoint(self.store, reason=f"supervisor_pre_task_{task.task_id}")

        prompt = self.build_resume_prompt(task.task_id, task.title, task.agent)
        cmd = ["agy", "--print", "--mode", "auto", "--output-format", "json"]
        if conversation_id:
            cmd.extend(["--conversation", conversation_id])
        cmd.append(prompt)

        if command_runner is not None:
            exit_code, stdout, stderr = command_runner(cmd, task)
        else:
            try:
                proc = subprocess.run(
                    cmd,
                    cwd=str(self.repo_root),
                    capture_output=True,
                    text=True,
                    timeout=self.session_timeout_seconds,
                    check=False,
                )
                exit_code, stdout, stderr = proc.returncode, proc.stdout or "", proc.stderr or ""
            except subprocess.TimeoutExpired as exc:
                exit_code, stdout, stderr = 124, "", f"Session timed out after {self.session_timeout_seconds}s: {exc}"

        if exit_code == 0:
            self.store.log_event(
                {
                    "event": "supervisor_cycle_succeeded",
                    "task_id": task.task_id,
                    "timestamp": utc_now_iso(),
                }
            )
            return {"action": "CYCLE_OK", "task_id": task.task_id}

        analysis = analyze_failure(exit_code, stdout, stderr, attempt=task.retry_count)
        if not analysis.retryable or task.retry_count >= self.max_retries_per_task:
            target_state = (
                TaskState.BLOCKED
                if not analysis.retryable
                else TaskState.FAILED
            )
            self.store.transition_task(
                task.task_id,
                target_state,
                failure_reason=f"[{analysis.failure_class.value}] {analysis.reason}",
                force=True,
            )
            state = self.store.load_state()
            if not analysis.retryable:
                state["mission_status"] = "BLOCKED"
                self.store.save_state(state)
            create_checkpoint(
                self.store,
                reason=f"supervisor_halted_{analysis.failure_class.value}",
                extra={"task_id": task.task_id, "reason": analysis.reason},
            )
            return {
                "action": "HALT_NON_RETRYABLE" if not analysis.retryable else "HALT_MAX_RETRIES",
                "task_id": task.task_id,
                "failure_class": analysis.failure_class.value,
                "reason": analysis.reason,
            }

        delay = analysis.retry_delay_seconds or 60.0
        next_retry = (datetime.now(timezone.utc) + timedelta(seconds=delay)).isoformat()
        self.store.transition_task(
            task.task_id,
            TaskState.RETRY_SCHEDULED,
            failure_reason=f"[{analysis.failure_class.value}] {analysis.reason}",
            next_retry_at=next_retry,
            force=True,
        )
        create_checkpoint(
            self.store,
            reason=f"supervisor_retry_{analysis.failure_class.value}",
            extra={"task_id": task.task_id, "next_retry_at": next_retry, "delay_seconds": delay},
        )
        return {
            "action": "RETRY_SCHEDULED",
            "task_id": task.task_id,
            "failure_class": analysis.failure_class.value,
            "delay_seconds": delay,
            "next_retry_at": next_retry,
        }

    def run_daemon(self, conversation_id: str | None = None, max_cycles: int = 100) -> int:
        signal.signal(signal.SIGINT, self.request_shutdown)
        signal.signal(signal.SIGTERM, self.request_shutdown)
        self.lock.acquire()
        try:
            for _ in range(max_cycles):
                if self._shutdown:
                    break
                result = self.run_single_cycle(conversation_id=conversation_id)
                print(json.dumps(result))
                action = result.get("action")
                if action in {"STOP_COMPLETED", "STOP_BLOCKED", "HALT_NON_RETRYABLE", "HALT_MAX_RETRIES", "NO_READY_TASKS"}:
                    return 0 if action == "STOP_COMPLETED" else 1
                if action == "RETRY_SCHEDULED":
                    sleep_s = min(float(result.get("delay_seconds", 60.0)), 3600.0)
                    self._interruptible_sleep(sleep_s)
                elif action == "WAIT_RETRY_WINDOW":
                    self._interruptible_sleep(60.0)
                else:
                    self._interruptible_sleep(5.0)
            return 0
        finally:
            self.lock.release()

    def _interruptible_sleep(self, seconds: float) -> None:
        end = time.monotonic() + seconds
        while not self._shutdown and time.monotonic() < end:
            time.sleep(min(1.0, end - time.monotonic()))


def main() -> int:
    parser = argparse.ArgumentParser(description="ImmersiveMart external recovery supervisor")
    parser.add_argument("--once", action="store_true", help="Run a single supervised cycle")
    parser.add_argument("--daemon", action="store_true", help="Run bounded recovery loop until COMPLETED")
    parser.add_argument("--status", action="store_true", help="Print reconciled mission status")
    parser.add_argument("--conversation", default=None, help="Optional Antigravity conversation ID to resume")
    args = parser.parse_args()

    sup = MissionSupervisor()
    if args.status:
        print(json.dumps(reconcile_mission(sup.store), indent=2))
        return 0
    if args.once:
        sup.lock.acquire()
        try:
            print(json.dumps(sup.run_single_cycle(conversation_id=args.conversation), indent=2))
            return 0
        finally:
            sup.lock.release()
    if args.daemon:
        return sup.run_daemon(conversation_id=args.conversation)
    parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
