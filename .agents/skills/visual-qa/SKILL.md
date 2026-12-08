---
name: visual-qa
description: >-
  Launch ImmersiveMart full-stack, capture 8 required 3D viewpoints + UI screenshots in Chromium, inspect actual PNGs, and log defects.
---

# Workflow: visual-qa

## Steps
1. Verify backend `/actuator/health` and frontend dev/preview server are reachable.
2. Run `npx playwright test tests/visual/capture_store_views.spec.ts` to capture `docs/screenshots/*.png`.
3. Inspect every captured PNG with `read_file` for lighting, textures, signage, shelf alignment, trolley contents, and zero console errors.

## Executable Entry Point
Run `python3 engineering/workflows/visual_qa.py` or orchestrate via `engineering/orchestrator/orchestrator.py`.
