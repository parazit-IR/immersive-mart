# ImmersiveMart — Autonomous Recovery & Operations Guide

## 1. Persistent Mission State
All autonomous mission state is stored atomically outside conversation memory under `.mission/`:
- `.mission/state.json` — Mission status, current phase, active task, completed/pending counts, checkpoint ID, Git revision, and `auto_continue` flag.
- `.mission/tasks.json` — Complete 25-task backlog governed by the 12-state Task State Machine (`PENDING`, `READY`, `IN_PROGRESS`, `IMPLEMENTED`, `TESTING`, `REVIEW`, `REWORK`, `VERIFIED`, `COMPLETED`, `RETRY_SCHEDULED`, `BLOCKED`, `FAILED`).
- `.mission/checkpoints/*.json` — Durable snapshots created at every phase boundary and emergency quota interruption.
- `.mission/events.jsonl` — Append-only audit log of tool adapter runs, task transitions, and hook events.

## 2. Native Antigravity Integration
- **16 Custom Subagents**: `.agents/agents/*.md`
- **7 Workflow Skills**: `.agents/skills/*/SKILL.md` paired with `engineering/workflows/*.py`
- **Lifecycle Hooks (`.agents/hooks.json`)**:
  - `SessionStart`: Injects reconciled `.mission/state.json` context automatically.
  - `PostToolUse`: Logs shell command telemetry to `.mission/events.jsonl`.
  - `Stop`: Captures emergency checkpoints when quota/rate-limit errors occur and stops automatically once `mission_status == "COMPLETED"`.

## 3. External Recovery Supervisor (`engineering/recovery/supervisor.py`)
Independent of AI model context, using documented `agy` CLI commands (`agy usage --json` and `agy --print --mode auto --output-format json`):
- **Inspect Reconciled State**:
  ```bash
  python3 engineering/recovery/supervisor.py --status
  ```
- **Run Single Recovery Cycle**:
  ```bash
  python3 engineering/recovery/supervisor.py --once
  ```
- **Optional Unattended Scheduler Templates** (user-authorized one-time install only; never installed without explicit permission):
  - Systemd user unit template: `engineering/recovery/immersivemart-supervisor.service`
  - User crontab template: `engineering/recovery/cron.example`
- **Automatic Shutdown**: Once `.mission/state.json` reaches `mission_status: "COMPLETED"`, the supervisor exits cleanly with status `0` and releases `.mission/supervisor.lock`.
