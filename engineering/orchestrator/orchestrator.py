#!/usr/bin/env python3
"""Master Orchestrator CLI for ImmersiveMart mission state, checkpoints, and doc sync."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from engineering.harness.checkpoints import create_checkpoint
from engineering.harness.models import TaskState
from engineering.harness.recovery import reconcile_mission
from engineering.harness.state_store import MissionStateStore, utc_now_iso
from engineering.orchestrator.backlog import default_backlog


def sync_markdown_views(store: MissionStateStore) -> None:
    state = store.load_state()
    tasks = store.load_tasks()

    # Sync PROJECT_STATE.md
    ps_lines = [
        "# ImmersiveMart — Project State",
        "",
        f"- **Project ID**: `{state.get('project_id')}`",
        f"- **Mission Status**: `{state.get('mission_status')}`",
        f"- **Current Phase**: `Phase {state.get('current_phase')}`",
        f"- **Active Task**: `{state.get('active_task') or 'None'}`",
        f"- **Completed Tasks**: `{len(state.get('completed_tasks', []))} / {len(tasks)}`",
        f"- **Remaining Work**: `{state.get('remaining_work')}`",
        f"- **Last Successful Checkpoint**: `{state.get('last_successful_checkpoint') or 'None'}`",
        f"- **Last Verified Git Revision**: `{state.get('last_verified_git_revision') or 'UNCOMMITTED'}`",
        f"- **Last Known Build Status**: `{state.get('last_known_build_status')}`",
        f"- **Auto Continue**: `{state.get('auto_continue')}`",
        f"- **Updated At**: `{state.get('updated_at')}`",
        "",
        "## Phase Completion Summary",
        "",
        "| Phase | Completed / Total | Status |",
        "| :--- | :--- | :--- |",
    ]
    phases = sorted({t.phase for t in tasks})
    for p in phases:
        p_tasks = [t for t in tasks if t.phase == p]
        done = sum(1 for t in p_tasks if t.status == TaskState.COMPLETED.value)
        p_status = "COMPLETED" if done == len(p_tasks) else ("IN_PROGRESS" if any(t.status != TaskState.PENDING.value for t in p_tasks) else "PENDING")
        ps_lines.append(f"| Phase {p} | {done} / {len(p_tasks)} | `{p_status}` |")

    (store.repo_root / "PROJECT_STATE.md").write_text("\n".join(ps_lines) + "\n", encoding="utf-8")

    # Sync TASKS.md
    t_lines = [
        "# ImmersiveMart — Task Backlog & Execution Ledger",
        "",
        f"_Synchronized from `.mission/tasks.json` at `{utc_now_iso()}`_",
        "",
        "| ID | Phase | Title | Agent | Dependencies | Status | Test Results | Review | Commit |",
        "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
    ]
    for t in tasks:
        deps = ", ".join(t.dependencies) if t.dependencies else "-"
        commit = f"`{t.git_commit[:8]}`" if t.git_commit else "-"
        t_lines.append(
            f"| `{t.task_id}` | {t.phase} | {t.title} | `{t.agent}` | {deps} | `{t.status}` | {t.test_results} | {t.review_results} | {commit} |"
        )
    (store.repo_root / "TASKS.md").write_text("\n".join(t_lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="ImmersiveMart Master Orchestrator CLI")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_init = sub.add_parser("init", help="Initialize mission state and backlog")
    p_init.add_argument("--overwrite", action="store_true")

    sub.add_parser("status", help="Show mission state")
    sub.add_parser("next", help="Show next eligible task")
    sub.add_parser("reconcile", help="Reconcile workspace & interrupted tasks")
    sub.add_parser("sync-docs", help="Sync PROJECT_STATE.md and TASKS.md")

    p_tr = sub.add_parser("transition", help="Transition a task to a new state")
    p_tr.add_argument("task_id")
    p_tr.add_argument("state", choices=[s.value for s in TaskState])
    p_tr.add_argument("--test-results", default=None)
    p_tr.add_argument("--review-results", default=None)
    p_tr.add_argument("--commit", default=None)
    p_tr.add_argument("--failure", default=None)
    p_tr.add_argument("--force", action="store_true")

    p_cp = sub.add_parser("checkpoint", help="Create a durable checkpoint")
    p_cp.add_argument("reason")
    p_cp.add_argument("--label", default=None)

    p_build = sub.add_parser("build-status", help="Record last known build status")
    p_build.add_argument("status")

    args = parser.parse_args()
    store = MissionStateStore(REPO_ROOT)

    if args.cmd == "init":
        state = store.init_mission(default_backlog(), overwrite=args.overwrite)
        sync_markdown_views(store)
        print(json.dumps(state, indent=2))
    elif args.cmd == "status":
        print(json.dumps(store.load_state(), indent=2))
    elif args.cmd == "next":
        nxt = store.select_next_task()
        print(json.dumps(nxt.to_dict() if nxt else None, indent=2))
    elif args.cmd == "reconcile":
        rep = reconcile_mission(store)
        sync_markdown_views(store)
        print(json.dumps(rep, indent=2))
    elif args.cmd == "sync-docs":
        sync_markdown_views(store)
        print("Synced PROJECT_STATE.md and TASKS.md")
    elif args.cmd == "transition":
        task = store.transition_task(
            args.task_id,
            TaskState(args.state),
            test_results=args.test_results,
            review_results=args.review_results,
            git_commit=args.commit,
            failure_reason=args.failure,
            force=args.force,
        )
        sync_markdown_views(store)
        print(json.dumps(task.to_dict(), indent=2))
    elif args.cmd == "checkpoint":
        cp = create_checkpoint(store, reason=args.reason, label=args.label)
        sync_markdown_views(store)
        print(json.dumps({"checkpoint_id": cp["checkpoint_id"], "git_revision": cp["git_revision"]}, indent=2))
    elif args.cmd == "build-status":
        state = store.load_state()
        state["last_known_build_status"] = args.status
        store.save_state(state)
        sync_markdown_views(store)
        print(json.dumps({"last_known_build_status": args.status}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
