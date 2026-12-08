---
name: release-readiness
description: >-
  Execute full ImmersiveMart release gates, Docker Compose verification, OpenAPI export, Git tag v1.0.0, archive packaging, and automation shutdown.
---

# Workflow: release-readiness

## Steps
1. Run `infrastructure/ci/ci-gate.sh` and confirm all 27 Final Acceptance Criteria pass.
2. Verify `docker compose up -d --build` healthy startup and smoke test.
3. Package `immersive-mart-release.zip`, verify archive contents & zero secrets, tag `v1.0.0`, and mark `.mission/state.json` `COMPLETED`.

## Executable Entry Point
Run `python3 engineering/workflows/release.py` or orchestrate via `engineering/orchestrator/orchestrator.py`.
