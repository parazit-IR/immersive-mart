"""Startup crash recovery and workspace reconciliation for ImmersiveMart."""
from __future__ import annotations

import subprocess
from pathlib import Path
from typing import Any

from engineering.harness.checkpoints import create_checkpoint, load_latest_checkpoint
from engineering.harness.models import TaskState
from engineering.harness.state_store import MissionStateStore, utc_now_iso


def _git_porcelain(repo_root: Path) -> list[str]:
    try:
        proc = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=str(repo_root),
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        if proc.returncode != 0:
            return []
        return [line for line in proc.stdout.splitlines() if line.strip()]
    except Exception:
        return []


def reconcile_mission(store: MissionStateStore) -> dict[str, Any]:
    """Execute the 10-step autonomous recovery procedure without discarding uncommitted work."""
    state = store.load_state()
    tasks = store.load_tasks()
    dirty_files = _git_porcelain(store.repo_root)
    latest_cp = load_latest_checkpoint(store)

    interrupted: list[str] = []
    for task in tasks:
        if task.status in {
            TaskState.IN_PROGRESS.value,
            TaskState.IMPLEMENTED.value,
            TaskState.TESTING.value,
        }:
            interrupted.append(task.task_id)

    promoted = store.promote_ready_tasks(tasks)
    if promoted:
        store.save_tasks(tasks)
        state = store._build_state_snapshot(state, tasks)
        store.save_state(state)

    next_task = store.select_next_task()
    report = {
        "reconciled_at": utc_now_iso(),
        "mission_status": state.get("mission_status"),
        "current_phase": state.get("current_phase"),
        "last_checkpoint": latest_cp.get("checkpoint_id") if latest_cp else None,
        "uncommitted_changes_preserved": len(dirty_files),
        "interrupted_tasks": interrupted,
        "newly_promoted_ready": promoted,
        "next_eligible_task": next_task.task_id if next_task else None,
        "completed_tasks": len(state.get("completed_tasks", [])),
        "remaining_work": state.get("remaining_work", 0),
    }

    store.log_event({"event": "workspace_reconciled", **report})
    if interrupted:
        create_checkpoint(store, reason="recovery_reconciliation", extra={"interrupted": interrupted})
    return report
