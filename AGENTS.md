---
description: Core engineering rules, architecture boundaries, and autonomous workflow governance for ImmersiveMart.
---

# ImmersiveMart — Engineering Rules & Agent Governance (`AGENTS.md`)

## 1. Mission & Source of Truth
- **Specification**: `MISSION.md`
- **Machine-Readable State**: `.mission/state.json` & `.mission/tasks.json` (atomic writes via `engineering/harness/state_store.py`)
- **Human-Readable Memory**: `PROJECT_STATE.md`, `TASKS.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, `docs/decisions/`
- Always reconcile `.mission/state.json` and Git status before starting or resuming any task. Never rely solely on conversation transcript memory.

## 2. Monorepo Boundaries
- `apps/web`: React 18.3 + TypeScript + Vite + Tailwind + Zustand frontend shell, HUD, Cart/Checkout, Admin UI.
- `apps/backend`: Java 21 + Spring Boot 3.4 modular monolith (`catalog`, `inventory`, `cart`, `order`, `payment`, `admin`, `common`) + PostgreSQL 16 + Flyway.
- `packages/shared`: Pure TypeScript DTOs, SKU schemas, integer-cent money/discount math, store layout types. Zero React/Three imports.
- `packages/three-engine`: Reusable Three.js / React Three Fiber 3D scene, PBR lighting/HDRI, instanced product shelves, first-person navigation, collision world, 3D Bezier shelf-to-cart transfer, deterministic cart bin-packer.
- `packages/design-system`: Reusable architectural UI primitives, tokens, glass panels, accessible dialogs/drawers.
- `assets/`: Blender scripts & `.blend` files (`blender/`), exported GLB assets (`models/`), procedural PBR & label textures (`textures/`), material presets (`materials/`), visual reference board (`references/`), license manifest (`licenses/`).
- `engineering/`: Autonomous harness, tool adapters, workflow scripts, external recovery supervisor, and harness self-tests. Never mix harness code into `apps/` or `packages/`.
- `tests/`: Automated unit, integration, E2E, visual regression, and performance suites.

## 3. Hard Quality & Security Gates
- **Server Authority**: Backend NEVER trusts client-submitted prices, discounts, or totals. All monetary arithmetic uses `BigDecimal` (backend) or integer cents (frontend preview).
- **Idempotency & Stock Safety**: Checkout requires an `Idempotency-Key` header and validates/deducts inventory atomically with optimistic locking (`@Version`).
- **Secrets Hygiene**: Never hardcode production secrets, API tokens, or credentials in code, logs, or Git history. Read secrets/admin credentials via environment variables.
- **Interaction Invariants**:
  - Single-click vs. double-click uses a `220ms` debounce so double-clicking adds **exactly 1 unit** without opening the detail modal.
  - Logical cart (`useCartStore` synced with backend) is the single source of truth for the physical 3D trolley.
  - Player & trolley collision prevents walking or camera clipping through walls, shelves, islands, coolers, or counters.
- **Visual Verification**: Never claim cinematic visual quality from source code alone; inspect actual Playwright-rendered browser screenshots in `docs/screenshots/`.
- **Test Integrity**: Never weaken, skip, or delete assertions merely to turn a test green.

## 4. Antigravity Organization
- 16 specialized custom subagents are defined under `.agents/agents/*.md` and mirrored in `engineering/agents/registry.json`.
- 7 operational workflow skills live under `.agents/skills/*/SKILL.md` paired with executable scripts in `engineering/workflows/`.
- Lifecycle hooks in `.agents/hooks.json` invoke `engineering/harness/hooks.py` (`SessionStart`, `PostToolUse`, `Stop`).
- Use independent subagents (`qa-engineer`, `code-reviewer`, `security-engineer`) for quality gate verification before marking milestones complete.

## 5. Git Discipline
- Commit coherent, verified milestones on `main` using conventional prefixes (`feat(...)`, `fix(...)`, `chore(...)`, `docs(...)`, `test(...)`).
- Never force-push, never delete user changes, never push to external remotes without explicit authorization.
