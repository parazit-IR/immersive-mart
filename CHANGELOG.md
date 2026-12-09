# Changelog

All notable changes to ImmersiveMart are documented in this file.

## [1.0.0] - 2026-12-08

### Added
- **Phase 0 — Autonomous Engineering Infrastructure**:
  - Persisted mission specification (`MISSION.md`), rules (`AGENTS.md`), roadmap (`ROADMAP.md`), architecture (`ARCHITECTURE.md`), and 5 ADRs (`docs/decisions/ADR-001..005`).
  - Established 16 native Antigravity custom subagents (`.agents/agents/*.md`), 7 operational workflow skills (`.agents/skills/*/SKILL.md` + `engineering/workflows/*.py`), and native lifecycle hooks (`.agents/hooks.json` + `engineering/harness/hooks.py`).
  - Built atomic 12-state mission task store (`engineering/harness/state_store.py`), checkpoint manager, structured tool adapters, and external quota/crash recovery supervisor (`engineering/recovery/supervisor.py`), verified by 7/7 simulation tests.
- **Phases 1–4 — Cinematic 3D Supermarket, 36-SKU Catalog & Physical 3D Trolley**:
  - Bootstrapped npm workspaces (`packages/shared`, `packages/design-system`, `packages/three-engine`, `apps/web`) pinned to React 18.3, Three.js 0.169, React Three Fiber 8.17, Drei 9.117, Postprocessing 2.16, Zustand 5, and Tailwind CSS 3.4.
  - Built Blender 5.3.0 headless asset pipeline producing 3 `.blend` source files and 17 GLB 2.0 models (12 packaging archetypes, galvanized wire shopping trolley, gondola/dairy/produce/checkout fixtures) plus procedural Pillow PBR terrazzo/birch/metal maps, visual reference board, 36 high-DPI product labels, and verified `assets/licenses/LICENSE_INVENTORY.json`.
  - Implemented 28m×32m×4.6m flagship store with procedural interior HDRI, honed terrazzo reflections, swept capsule+trolley collision (`StoreCollisionWorld`), desktop + mobile touch navigation, 36 unique SKUs populated across ~3,500+ instanced shelf meshes, per-instance hover outline, `220ms`-debounced single-click 360° 3D Product Detail Drawer, `680ms` cubic-Bezier 3D shelf-to-cart transfer animation, and deterministic collision-aware 3D basket bin-packing (`cartPacker.ts`).
- **Phases 5–6 — Java 21 Spring Boot 3.4 Backend, PostgreSQL 16 & Administration**:
  - Implemented modular monolith (`catalog`, `inventory`, `cart`, `order`, `payment`, `admin`, `common`) with PostgreSQL 16, Flyway V1 schema & V2 36-SKU seed migrations, OpenAPI 3.1 (`docs/api/openapi.json`), and Actuator health probes.
  - Delivered server-authoritative `BigDecimal` pricing/discounts/delivery math, JPA `@Version` optimistic locking, session-scoped `Idempotency-Key` checkout deduplication, extensible `PaymentGateway` (`SimulatedPaymentProvider`), anti-IDOR `X-Session-Token` order ownership enforcement, and RBAC-protected `/admin` portal with audit logging.
- **Phases 7–9 — Visual Polish, Independent Reviews, QA, Benchmarks & Docker Release**:
  - Refined merchandising shelf density, 1024px non-clipping department/aisle signage, shared GPU texture cache, and `preserveDrawingBuffer` 360° inspector; visually inspected all 11 rendered `1440×900` screenshots.
  - Remediated all High & Medium findings from independent Code Review and OWASP Security Audit.
  - Verified full Playwright E2E + `@axe-core/playwright` accessibility suite, 4-preset WebGL & API performance benchmarks, Docker Compose clean containerized build & healthchecks, complete handover documentation, Git tag `v1.0.0`, and `immersive-mart-release.zip`.
