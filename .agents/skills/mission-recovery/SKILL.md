---
name: mission-recovery
description: >-
  Recover ImmersiveMart after crash, context reset, or model usage quota exhaustion without losing or duplicating verified work.
---

# Workflow: mission-recovery

## Steps
1. Run `python3 engineering/orchestrator/orchestrator.py reconcile` to inspect Git status, checkpoints, and interrupted tasks.
2. Never discard uncommitted changes or regenerate already-completed verified components.
3. Resume the interrupted or next eligible READY task cleanly.

## Executable Entry Point
Run `python3 engineering/workflows/recovery.py` or orchestrate via `engineering/orchestrator/orchestrator.py`.
