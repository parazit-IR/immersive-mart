---
name: asset-pipeline-3d
description: >-
  Generate, validate, optimize, and license-audit ImmersiveMart 3D supermarket GLB models and PBR packaging textures.
---

# Workflow: asset-pipeline-3d

## Steps
1. Generate high-DPI PBR & product packaging textures via `python3 assets/blender/generate_textures.py`.
2. Export beveled/sculpted GLB fixtures, trolley, and 12 product archetypes via Blender or deterministic Python GLB builder (`python3 assets/blender/generate_models.py`).
3. Verify GLB headers, byte sizes, and `assets/licenses/LICENSE_INVENTORY.json`.

## Executable Entry Point
Run `python3 engineering/workflows/asset_pipeline.py` or orchestrate via `engineering/orchestrator/orchestrator.py`.
