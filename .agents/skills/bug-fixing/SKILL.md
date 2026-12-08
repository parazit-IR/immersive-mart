---
name: bug-fixing
description: >-
  Reproduce an ImmersiveMart defect, add a regression test, fix root cause, verify affected suites, and record evidence.
---

# Workflow: bug-fixing

## Steps
1. Reproduce the bug cleanly and capture failing command output or screenshot.
2. Add an automated unit, integration, or Playwright regression test.
3. Fix the root cause without weakening assertions, re-run affected tests, and commit with `fix(...): ...`.

## Executable Entry Point
Run `python3 engineering/workflows/bug_fix.py` or orchestrate via `engineering/orchestrator/orchestrator.py`.
