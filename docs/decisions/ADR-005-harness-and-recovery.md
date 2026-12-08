# ADR-005: Native Antigravity Harness, Lifecycle Hooks & External Recovery Supervisor

- **Status**: Accepted
- **Date**: 2026-12-08
- **Owner**: Master Orchestrator / DevOps Agent

## Context
A multi-phase autonomous software engineering mission may encounter context limits, process exits, or model usage quotas. State must survive independently of conversation memory without violating provider limits or relying on unsupported configuration formats.

## Decision
1. Use officially verified Antigravity 1.5.26 native formats: `.agents/agents/*.md` for 16 custom subagents, `.agents/skills/*/SKILL.md` for 7 operational workflow skills (replacing deprecated `.agents/workflows/*.md`), `.agents/hooks.json` for `SessionStart`, `PostToolUse`, and `Stop` lifecycle hooks, and `run_workflow` scripts where multi-agent fan-out adds value.
2. Persist machine-readable mission truth in `.mission/state.json`, `.mission/tasks.json`, `.mission/events.jsonl`, and `.mission/checkpoints/` using atomic temp-file + `fsync` + `os.replace` writes.
3. Provide a standalone Python external recovery supervisor (`engineering/recovery/supervisor.py`) with `fcntl` lock files, 10 explicit failure classes, `Retry-After` honoring, exponential backoff with jitter, `agy usage --json` checks, headless `agy -p --mode auto --output-format json` resumption, and automatic shutdown once `mission_status == "COMPLETED"`.

## Consequences
- Interrupted runs recover deterministically from the last verified checkpoint without duplicating completed work or polling aggressively.
