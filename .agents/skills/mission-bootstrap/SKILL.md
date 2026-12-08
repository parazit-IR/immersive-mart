---
name: mission-bootstrap
description: >-
  Bootstrap ImmersiveMart autonomous engineering environment, discover capabilities, verify harness tests, and initialize mission state.
---

# Workflow: mission-bootstrap

## Steps
1. Run `python3 engineering/scripts/discover_capabilities.py` to populate `.mission/capabilities.json`.
2. Initialize mission state via `python3 engineering/orchestrator/orchestrator.py init`.
3. Run `python3 -m unittest discover -s engineering/tests -v` to verify atomic state, crash recovery, and quota classification.
4. Create checkpoint `CP-PHASE-0`.

## Executable Entry Point
Run `python3 engineering/workflows/bootstrap.py` or orchestrate via `engineering/orchestrator/orchestrator.py`.
