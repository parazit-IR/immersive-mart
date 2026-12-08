"""Proactive checkpoint creation and inspection for ImmersiveMart."""
from __future__ import annotations

import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from engineering.harness.state_store import MissionStateStore, atomic_write_json, utc_now_iso


def _git_output(repo_root: Path, args: list[str]) -> str:
    try:
        proc = subprocess.run(
            ["git", *args],
            cwd=str(repo_root),
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        return proc.stdout.strip() if proc.returncode == 0 else ""
    except Exception:
        return ""


def create_checkpoint(
    store: MissionStateStore,
    reason: str,
    *,
    label: str | None = None,
    extra: dict[str, Any] | None = None,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    cp_id = label or f"CP-{now.strftime('%Y%m%dT%H%M%SZ')}"
    state = store.load_state()
    tasks = [t.to_dict() for t in store.load_tasks()]

    git_rev = _git_output(store.repo_root, ["rev-parse", "HEAD"]) or "UNCOMMITTED"
    git_branch = _git_output(store.repo_root, ["rev-parse", "--abbrev-ref", "HEAD"]) or "main"
    dirty_lines = [
        line for line in _git_output(store.repo_root, ["status", "--porcelain"]).splitlines() if line.strip()
    ]

    checkpoint = {
        "checkpoint_id": cp_id,
        "created_at": utc_now_iso(),
        "reason": reason,
        "git_branch": git_branch,
        "git_revision": git_rev,
        "dirty_files": dirty_lines,
        "mission_status": state.get("mission_status"),
        "current_phase": state.get("current_phase"),
        "active_task": state.get("active_task"),
        "completed_count": len(state.get("completed_tasks", [])),
        "remaining_work": state.get("remaining_work"),
        "tasks_snapshot": tasks,
        "extra": extra or {},
    }

    cp_path = store.checkpoints_dir / f"{cp_id}.json"
    atomic_write_json(cp_path, checkpoint)

    state["last_successful_checkpoint"] = cp_id
    if git_rev != "UNCOMMITTED":
        state["last_verified_git_revision"] = git_rev
    store.save_state(state)
    store.log_event(
        {
            "event": "checkpoint_created",
            "checkpoint_id": cp_id,
            "reason": reason,
            "git_revision": git_rev,
            "dirty_file_count": len(dirty_lines),
        }
    )
    return checkpoint


def load_latest_checkpoint(store: MissionStateStore) -> dict[str, Any] | None:
    if not store.checkpoints_dir.exists():
        return None
    files = sorted(store.checkpoints_dir.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True)
    if not files:
        return None
    return json.loads(files[0].read_text(encoding="utf-8"))
