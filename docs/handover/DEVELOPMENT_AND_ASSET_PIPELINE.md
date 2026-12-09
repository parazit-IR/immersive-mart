# ImmersiveMart — Development & 3D Asset Pipeline Guide

## 1. Monorepo Development Commands
- `make test-harness` — Run autonomous harness & recovery simulation tests (`engineering/tests/`).
- `make test-unit` — Run Vitest unit suites (pricing cents math, collision world, deterministic 3D cart packer, click disambiguator).
- `make test-backend` — Run JUnit 5 + Spring Boot integration tests against PostgreSQL 16.
- `make test-e2e` — Run Playwright full-stack E2E & `@axe-core/playwright` accessibility suite.
- `make visual-qa` — Capture all 8 required 3D viewpoints + UI screenshots in `docs/screenshots/`.
- `make perf` — Measure real WebGL & API benchmarks across `Low / Medium / High / Ultra` presets.
- `make ci` — Run complete quality gate pipeline (`infrastructure/ci/ci-gate.sh`).

## 2. 3D Asset Pipeline (`assets/blender/`)
All 3D assets are generated procedurally and deterministically from version-controlled scripts:

1. **PBR Surface Maps & 36 Packaging Textures**:
   ```bash
   python3 assets/blender/generate_textures.py
   ```
   Generates seamless `1024×1024` terrazzo floor maps (`albedo`, `normal`, `roughness`), birch acoustic wall slat maps, brushed metal roughness, `assets/references/visual_reference_board.png`, and all 36 `512×512` branded packaging textures (`assets/textures/products/<SKU>.png`), mirrored automatically to `apps/web/public/assets/textures/`.

2. **Blender `.blend` Source Files & `.glb` Models**:
   ```bash
   blender --background --python assets/blender/generate_blender_assets.py
   ```
   Builds `product_archetypes.blend`, `shopping_trolley.blend`, and `supermarket_fixtures.blend`, exports 17 UV-unwrapped PBR GLB 2.0 files (`12` product archetypes normalized to `[-0.5, +0.5]`, `shopping_trolley.glb`, `gondola_shelf.glb`, `dairy_fridge.glb`, `produce_island.glb`, `checkout_counter.glb`), mirrors them to `apps/web/public/assets/models/`, and updates `assets/licenses/LICENSE_INVENTORY.json` and `ASSET_LICENSES.md`.

3. **Database Seed Synchronization**:
   Whenever `packages/shared/src/catalogSeed.ts` changes, regenerate Flyway V2 seed SQL:
   ```bash
   python3 infrastructure/database/generate_v2_seed.py
   ```
