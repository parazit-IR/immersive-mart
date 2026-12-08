# ImmersiveMart — System Architecture

## 1. Architectural Overview
ImmersiveMart is a browser-based cinematic 3D grocery shopping platform structured as a modular monorepo with a strict separation between the **Product Application** (`apps/`, `packages/`, `assets/`, `infrastructure/`) and the **Autonomous Engineering Harness** (`engineering/`, `.agents/`, `.mission/`).

```mermaid
flowchart LR
    Browser["Browser (Desktop / Mobile WebGL 2)"] --> Web["apps/web (React 18 + R3F + Zustand)"]
    Web --> Shared["packages/shared (DTOs & Cents Math)"]
    Web --> Design["packages/design-system (Architectural UI)"]
    Web --> Engine["packages/three-engine (3D Store, Collision, Cart Packer)"]
    Web -- "/api/v1/*" --> Backend["apps/backend (Java 21 + Spring Boot 3.4 Modular Monolith)"]
    Backend --> PG["PostgreSQL 16 + Flyway"]
    Backend --> Payment["PaymentGateway (SimulatedPaymentProvider)"]
```

## 2. Domain Boundaries
1. **3D Engine (`packages/three-engine`)**:
   - Owns scene graph, procedural interior HDRI (`PMREMGenerator`), PBR material library, instanced shelf rendering (~1,100 instances grouped by SKU/archetype), swept capsule/AABB collision world (`StoreCollisionWorld`) accounting for both player and forward trolley bounds, first-person & touch navigation controller, 680ms 3D cubic-Bezier shelf-to-cart transfer animator, and deterministic multi-layer 3D basket bin-packer (`cartPacker.ts`).
   - Completely decoupled from HTTP transport and React Router; communicates via typed callbacks and domain snapshots.
2. **Web Application (`apps/web`)**:
   - Hosts the R3F canvas, minimal architectural shopping HUD, product detail drawer with 360° 3D inspector, catalog search & 3D shelf waypoint locator, cart drawer, multi-step checkout flow, and RBAC-protected `/admin` portal.
   - Maintains logical cart synchronization with `/api/v1/carts/{sessionToken}` using a browser-persisted session token (`localStorage`).
3. **Backend Modular Monolith (`apps/backend`)**:
   - `catalog`: Categories, 36 SKUs, search/filter/sort queries, store fixtures & shelf placements.
   - `inventory`: Optimistic-locked (`@Version`) stock tracking (`quantity_on_hand`, `reserved_quantity`).
   - `cart`: Server-persisted shopping carts keyed by `session_token`.
   - `order`: Transactional checkout with `Idempotency-Key` deduplication, server-authoritative pricing/discounts/delivery fees (`BigDecimal`), and atomic stock deduction.
   - `payment`: Extensible `PaymentGateway` interface backed by `SimulatedPaymentProvider`.
   - `admin`: `ROLE_ADMIN`-protected endpoints for product/price/discount updates, inventory adjustments, shelf reassignments, order inspection, and audit logging.
   - `common`: RFC 7807 `ProblemDetail` error handling, Bean Validation, OpenAPI 3.1, Actuator health checks, security headers.

## 3. Store Physical Layout (Meters)
- Footprint: `28m wide (X: -14..+14) × 32m deep (Z: -16..+16) × 4.6m ceiling (Y: 0..4.6)`.
- Entrance & Cart Corral: `Z = +12.5m..+15.8m`.
- Fresh Produce Plaza: Front-left (`X: -11..-4.5, Z: +5..+11`).
- Central Aisles: 4 double-sided Gondola rows (`X = -6, -2, +2, +6`, `Z = -7..+2.5`), creating 3 wide central aisles (`2.8m` clear walkways) + 2 wide perimeter walkways.
- Dairy & Chilled Wall: Rear wall (`Z = -13.8m`).
- Frozen & Chilled Beverage Coolers: East wall (`X = +12.5m`).
- Checkout Plaza: Front-right (`X: +3.5..+11.5, Z: +7.5..+12.5`) with 3 lanes.

## 4. Architectural Decision Records
See `docs/decisions/` for ADRs `ADR-001` through `ADR-005`.
