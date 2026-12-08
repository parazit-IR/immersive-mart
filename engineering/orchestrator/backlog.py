"""ImmersiveMart prioritized mission backlog (Phases 0-9)."""
from __future__ import annotations

from engineering.harness.models import TaskRecord


def default_backlog() -> list[TaskRecord]:
    return [
        # Phase 0 — Autonomous Engineering Infrastructure
        TaskRecord(
            task_id="TASK-001",
            phase=0,
            title="Discover environment & Antigravity capabilities",
            agent="devops-engineer",
            dependencies=[],
            acceptance_criteria=[
                ".mission/capabilities.json records host OS, Node, Java, Maven, Docker, Chromium, Blender, and agy CLI",
            ],
        ),
        TaskRecord(
            task_id="TASK-002",
            phase=0,
            title="Establish native 16-agent organization, 7 workflow skills & hooks",
            agent="master-orchestrator",
            dependencies=["TASK-001"],
            acceptance_criteria=[
                "16 native custom subagents exist in .agents/agents/*.md with valid frontmatter",
                "7 workflow skills exist in .agents/skills/*/SKILL.md paired with engineering/workflows/*.py",
                ".agents/hooks.json implements SessionStart, PostToolUse, and Stop hooks",
            ],
        ),
        TaskRecord(
            task_id="TASK-003",
            phase=0,
            title="Verify harness state machine, adapters & simulated recovery tests",
            agent="qa-engineer",
            dependencies=["TASK-002"],
            acceptance_criteria=[
                "All harness & recovery simulation tests pass (atomic writes, crash recovery, 429/quota retry, non-retryable halt, lock contention)",
                "Phase 0 committed to main and checkpoint CP-PHASE-0 recorded",
            ],
        ),
        # Phase 1 — Walking Skeleton
        TaskRecord(
            task_id="TASK-004",
            phase=1,
            title="Bootstrap npm workspace packages (shared, design-system, three-engine, web)",
            agent="software-architect",
            dependencies=["TASK-003"],
            acceptance_criteria=[
                "Root package.json workspaces install cleanly with React 18.3, Three.js 0.169, R3F 8.17, Drei 9.117, Zustand 5, Tailwind 3",
                "packages/shared implements DTOs and integer-cent money/discount math with passing Vitest tests",
            ],
        ),
        TaskRecord(
            task_id="TASK-005",
            phase=1,
            title="Deliver walking skeleton 3D scene & Playwright smoke check",
            agent="frontend-engineer",
            dependencies=["TASK-004"],
            acceptance_criteria=[
                "Vite dev/prod build and TypeScript typecheck succeed with zero errors",
                "Minimal 3D store canvas renders in headless Chromium with zero console errors",
            ],
        ),
        # Phase 2 — Realistic Supermarket & Navigation
        TaskRecord(
            task_id="TASK-006",
            phase=2,
            title="Create visual reference board, PBR textures & 3D GLB asset pipeline",
            agent="environment-artist-3d",
            dependencies=["TASK-005"],
            acceptance_criteria=[
                "assets/references/VISUAL_REFERENCE_BOARD.md and color/lighting board created",
                "Procedural PBR textures (terrazzo, birch, metal, 36 product packaging labels) generated in assets/textures/",
                "Store fixtures, trolley, and 12 distinct product packaging GLB archetypes exported to assets/models/",
                "assets/licenses/LICENSE_INVENTORY.json documents 100% licensed original assets",
            ],
        ),
        TaskRecord(
            task_id="TASK-007",
            phase=2,
            title="Build photorealistic 28m×32m supermarket environment",
            agent="environment-artist-3d",
            dependencies=["TASK-006"],
            acceptance_criteria=[
                "Entrance glass doors, cart corral, produce plaza, 4 gondola rows (5 navigable lanes), dairy refrigerators, glass freezers, 3 checkout lanes, signage & ceiling track lights built",
            ],
        ),
        TaskRecord(
            task_id="TASK-008",
            phase=2,
            title="Implement first-person desktop/mobile navigation & swept collision world",
            agent="frontend-engineer",
            dependencies=["TASK-007"],
            acceptance_criteria=[
                "WASD/Arrow movement, drag-look & Esc-releasable Pointer Lock, touch joystick, aisle quick-jump & reset position work",
                "StoreCollisionWorld blocks walking/clipping through walls, shelves, produce islands, refrigerators, freezers & checkouts (verified by Vitest)",
            ],
        ),
        # Phase 3 — Grocery Product System
        TaskRecord(
            task_id="TASK-009",
            phase=3,
            title="Seed 36 distinct SKUs & populate ~1,100 instanced shelf products",
            agent="product-manager",
            dependencies=["TASK-008"],
            acceptance_criteria=[
                "36 distinct purchasable SKUs across 6 categories separated cleanly from ~1,100 visual shelf instances",
                "Readable shelf price rail labels rendered per SKU slot",
            ],
        ),
        TaskRecord(
            task_id="TASK-010",
            phase=3,
            title="Implement per-instance hover outline & single-click 3D product inspection drawer",
            agent="ui-ux-designer",
            dependencies=["TASK-009"],
            acceptance_criteria=[
                "Hover highlights only the single hovered product instance and shows name/price tooltip",
                "Single-click (220ms debounced) opens Product Detail Drawer with 360° 3D rotation viewer, ingredients, price, discount, stock, quantity selector & Add to Cart",
            ],
        ),
        # Phase 4 — Physical 3D Shopping Cart
        TaskRecord(
            task_id="TASK-011",
            phase=4,
            title="Implement camera-coupled physical 3D shopping trolley",
            agent="environment-artist-3d",
            dependencies=["TASK-010"],
            acceptance_criteria=[
                "Realistic metal trolley with basket, frame, handle & rotating casters tracks customer movement and spring-damped turning without obstructing view or clipping obstacles",
            ],
        ),
        TaskRecord(
            task_id="TASK-012",
            phase=4,
            title="Implement double-click 3D Bezier shelf-to-cart transfer & deterministic basket packing",
            agent="frontend-engineer",
            dependencies=["TASK-011"],
            acceptance_criteria=[
                "Double-click adds exact quantity 1 without opening detail drawer and animates the actual 3D product mesh from shelf into trolley basket",
                "cartPacker.ts deterministically packs items with zero AABB overlap and overflow handling (verified by Vitest)",
                "Logical cart and physical trolley meshes stay strictly synchronized on add/increment/decrement/remove/clear",
            ],
        ),
        # Phase 5 — Backend & Persistence
        TaskRecord(
            task_id="TASK-013",
            phase=5,
            title="Provision PostgreSQL 16 & author Flyway schema + 36-product seed migrations",
            agent="database-engineer",
            dependencies=["TASK-012"],
            acceptance_criteria=[
                "PostgreSQL 16 runs via Docker Compose and passes pg_isready",
                "Flyway V1 schema (constraints, indexes, optimistic lock) and V2 seed (6 categories, fixtures, 36 SKUs, inventory, shelf placements) apply cleanly",
            ],
        ),
        TaskRecord(
            task_id="TASK-014",
            phase=5,
            title="Implement Java 21 Spring Boot 3.4 modular monolith REST APIs",
            agent="backend-engineer",
            dependencies=["TASK-013"],
            acceptance_criteria=[
                "Catalog, categories, store-layout, inventory, persistent session cart, checkout, and order REST endpoints pass JUnit/Spring Boot integration tests against PostgreSQL",
                "OpenAPI 3.1 (/v3/api-docs) and Actuator (/actuator/health) verified",
            ],
        ),
        TaskRecord(
            task_id="TASK-015",
            phase=5,
            title="Integrate frontend with live Spring Boot API & persistent session cart",
            agent="frontend-engineer",
            dependencies=["TASK-014"],
            acceptance_criteria=[
                "Frontend loads catalog/store layout from /api/v1/* and persists shopping cart across full page refreshes in PostgreSQL",
            ],
        ),
        # Phase 6 — Checkout & Administration
        TaskRecord(
            task_id="TASK-016",
            phase=6,
            title="Build extensible simulated payment, server-authoritative checkout & order confirmation",
            agent="backend-engineer",
            dependencies=["TASK-015"],
            acceptance_criteria=[
                "PaymentGateway + SimulatedPaymentProvider implemented with Idempotency-Key deduplication, server-side BigDecimal pricing & atomic inventory deduction",
                "Frontend checkout validates customer/address/delivery method and renders persisted IM-2026-XXXXXX order confirmation",
            ],
        ),
        TaskRecord(
            task_id="TASK-017",
            phase=6,
            title="Build in-store catalog search/filter/locator & RBAC-protected Administration Portal",
            agent="frontend-engineer",
            dependencies=["TASK-016"],
            acceptance_criteria=[
                "Catalog search, category/price/availability filters, sorting, and 3D shelf waypoint locator work inside the store",
                "Spring Security ROLE_ADMIN protects /api/v1/admin/** and /admin UI manages products, pricing, inventory, shelf placements & orders",
            ],
        ),
        # Phase 7 — Cinematic Visual Refinement
        TaskRecord(
            task_id="TASK-018",
            phase=7,
            title="Implement procedural interior HDRI, PBR floor reflections, AO/Bloom & quality presets",
            agent="graphics-rendering-engineer",
            dependencies=["TASK-017"],
            acceptance_criteria=[
                "Low/Medium/High/Ultra graphics presets dynamically govern reflections, shadows, DPR, AO & subtle filmic Bloom",
            ],
        ),
        TaskRecord(
            task_id="TASK-019",
            phase=7,
            title="Capture & visually inspect all 8 store viewpoints + UI screenshots",
            agent="qa-engineer",
            dependencies=["TASK-018"],
            acceptance_criteria=[
                "All 8 required 3D viewpoints + UI screenshots captured at 1440×900 in docs/screenshots/",
                "Actual rendered PNGs inspected via image read and iteratively refined until visually convincing with zero broken textures or geometry intersections",
            ],
        ),
        # Phase 8 — Quality, Security & Optimization
        TaskRecord(
            task_id="TASK-020",
            phase=8,
            title="Run comprehensive Playwright E2E & accessibility test suite",
            agent="qa-engineer",
            dependencies=["TASK-019"],
            acceptance_criteria=[
                "All Playwright E2E journeys (navigation, collision, hover, click, double-click 3D flight, cart sync, reload persistence, search, stock limit, checkout, admin) and accessibility checks pass with zero console errors",
            ],
        ),
        TaskRecord(
            task_id="TASK-021",
            phase=8,
            title="Perform independent Code Review & OWASP Security Audit",
            agent="security-engineer",
            dependencies=["TASK-020"],
            acceptance_criteria=[
                "Independent code-reviewer & security-engineer audits completed; docs/testing/SECURITY_REPORT.md records dependency, OWASP, auth, server pricing & secret checks with zero unaddressed critical/high findings",
            ],
        ),
        TaskRecord(
            task_id="TASK-022",
            phase=8,
            title="Measure real WebGL & API performance benchmarks across graphics presets",
            agent="performance-engineer",
            dependencies=["TASK-021"],
            acceptance_criteria=[
                "docs/testing/PERFORMANCE_REPORT.md & .mission/reports/performance.json record real measured FPS, frame times, draw calls, triangles, memory, asset sizes, load times, API latencies & hardware specs",
            ],
        ),
        # Phase 9 — Final Delivery
        TaskRecord(
            task_id="TASK-023",
            phase=9,
            title="Finalize Docker Compose, Makefile, CI gates & verify clean containerized startup",
            agent="devops-engineer",
            dependencies=["TASK-022"],
            acceptance_criteria=[
                "docker compose up -d --build builds and starts postgres, backend & web with healthy status and passing containerized smoke test",
            ],
        ),
        TaskRecord(
            task_id="TASK-024",
            phase=9,
            title="Complete full documentation suite, OpenAPI export & QA acceptance checklist",
            agent="documentation-engineer",
            dependencies=["TASK-023"],
            acceptance_criteria=[
                "README.md, ARCHITECTURE.md, docs/api/openapi.json, docs/api/API_REFERENCE.md, docs/database/DATABASE.md, docs/testing/QA_REPORT.md, ACCEPTANCE_CHECKLIST.md (27/27 verified), and docs/handover/* complete",
            ],
        ),
        TaskRecord(
            task_id="TASK-025",
            phase=9,
            title="Tag Git v1.0.0, package immersive-mart-release.zip & stop automations",
            agent="release-manager",
            dependencies=["TASK-024"],
            acceptance_criteria=[
                "All 27 Final Acceptance Criteria verified; .mission/state.json marked COMPLETED with auto_continue=false",
                "Annotated Git tag v1.0.0 created and immersive-mart-release.zip verified cleanly",
            ],
        ),
    ]
