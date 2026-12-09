#!/usr/bin/env python3
"""Antigravity native lifecycle hook entrypoint (.agents/hooks.json).

Strict protojson camelCase output contract:
- SessionStart -> {"injectSteps": [{"systemMessage": {"systemMessage": "..."}}]} or {}
- PostToolUse  -> {}
- Stop         -> {"decision": "continue", "reason": "..."} or {}
"""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from engineering.harness.checkpoints import create_checkpoint
from engineering.harness.models import TaskState
from engineering.harness.state_store import MissionStateStore, utc_now_iso

QUOTA_PATTERN = re.compile(
    r"(429|quota|rate.?limit|resource_exhausted|too many requests|usage limit)",
    re.IGNORECASE,
)


def handle_session_start(payload: dict) -> dict:
    store = MissionStateStore(REPO_ROOT)
    if not store.state_path.exists():
        return {}
    state = store.load_state()
    next_task = store.select_next_task()
    msg = (
        f"[ImmersiveMart Mission Hook] status={state.get('mission_status')} "
        f"phase={state.get('current_phase')} "
        f"completed={len(state.get('completed_tasks', []))} "
        f"remaining={state.get('remaining_work')} "
        f"lastCheckpoint={state.get('last_successful_checkpoint')} "
        f"nextTask={next_task.task_id + ' (' + next_task.title + ')' if next_task else 'NONE'}. "
        "Reconcile .mission/state.json and continue autonomously."
    )
    return {"injectSteps": [{"systemMessage": {"systemMessage": msg}}]}


def handle_post_tool_use(payload: dict) -> dict:
    store = MissionStateStore(REPO_ROOT)
    if not store.mission_dir.exists():
        return {}
    if store.state_path.exists():
        try:
            if store.load_state().get("mission_status") == "COMPLETED":
                return {}
        except Exception:
            pass
    tool_call = payload.get("toolCall") or {}
    name = tool_call.get("name", "unknown")
    args = tool_call.get("args") or {}
    cmd = args.get("CommandLine") or args.get("toolSummary") or ""
    store.log_event(
        {
            "event": "hook_post_tool_use",
            "tool": name,
            "summary": str(cmd)[:180],
            "error": payload.get("error") or None,
            "step_idx": payload.get("stepIdx"),
        }
    )
    return {}


def handle_stop(payload: dict) -> dict:
    store = MissionStateStore(REPO_ROOT)
    if not store.state_path.exists():
        return {}

    state = store.load_state()
    term_reason = str(payload.get("terminationReason") or "")
    error_text = str(payload.get("error") or "")
    continuation_active = bool(payload.get("continuationActive", False))
    execution_num = int(payload.get("executionNum") or 0)

    # 1. Capture quota/rate-limit error checkpoints immediately
    if term_reason == "ERROR" and QUOTA_PATTERN.search(error_text):
        active_id = state.get("active_task")
        retry_at = (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
        if active_id:
            try:
                store.transition_task(
                    active_id,
                    TaskState.RETRY_SCHEDULED,
                    failure_reason=f"Usage/quota limit detected by Stop hook: {error_text[:200]}",
                    next_retry_at=retry_at,
                    force=True,
                )
            except Exception:
                pass
        create_checkpoint(
            store,
            reason="quota_limit_emergency_checkpoint",
            extra={"error": error_text[:240], "next_retry_at": retry_at},
        )
        return {}

    # 2. Stop cleanly if mission finished, blocked, or paused
    if state.get("mission_status") in {"COMPLETED", "BLOCKED", "PAUSED_QUOTA"}:
        return {}
    if not state.get("auto_continue", False):
        return {}

    # 3. Prevent continuation loops, subagent interference, or overriding errors/cancellations
    last_input = str(payload.get("lastUserInput") or "").lower()
    if "perform an independent" in last_input:
        return {}
    if term_reason != "NO_TOOL_CALL" or continuation_active or execution_num >= 2:
        return {}

    next_task = store.select_next_task()
    if next_task is None:
        return {}

    return {
        "decision": "continue",
        "reason": (
            f"ImmersiveMart mission is still IN_PROGRESS (remaining={state.get('remaining_work')}). "
            f"Continue immediately with {next_task.task_id}: {next_task.title} "
            f"(agent={next_task.agent}) and verify acceptance criteria."
        ),
    }


def main() -> int:
    event = sys.argv[1] if len(sys.argv) > 1 else ""
    try:
        raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else {}
    except Exception:
        payload = {}

    try:
        if event == "session-start":
            out = handle_session_start(payload)
        elif event == "post-tool-use":
            out = handle_post_tool_use(payload)
        elif event == "stop":
            out = handle_stop(payload)
        else:
            out = {}
    except Exception:
        out = {}

    sys.stdout.write(json.dumps(out) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
