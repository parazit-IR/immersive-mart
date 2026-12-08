---
name: feature-development
description: >-
  Execute a ready ImmersiveMart backlog task end-to-end through implementation, testing, independent review, checkpointing, and commit.
---

# Workflow: feature-development

## Steps
1. Inspect next ready task via `python3 engineering/orchestrator/orchestrator.py next`.
2. Transition task to `IN_PROGRESS` and create pre-task checkpoint.
3. Implement changes strictly inside module boundaries, run unit/integration tests, obtain review, transition `VERIFIED -> COMPLETED`, and commit.

## Executable Entry Point
Run `python3 engineering/workflows/feature_dev.py` or orchestrate via `engineering/orchestrator/orchestrator.py`.
