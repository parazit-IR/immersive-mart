# ImmersiveMart — Final Acceptance Criteria Verification Checklist (27 / 27)

Every mandatory criterion from `MISSION.md` Section 23 is verified with concrete automated test or artifact evidence:

| # | Acceptance Criterion | Status | Verification Evidence |
| :-: | :--- | :---: | :--- |
| 1 | The application starts successfully | **VERIFIED** | Spring Boot `/actuator/health` `UP`, Vite preview/Nginx `:3000` `200 OK`, Docker Compose healthchecks |
| 2 | A customer enters the 3D supermarket | **VERIFIED** | `tests/e2e/full_journey.spec.ts`, [`docs/screenshots/01-store-entrance.png`](../screenshots/01-store-entrance.png) |
| 3 | The customer walks through the shopping aisles | **VERIFIED** | `tests/e2e/full_journey.spec.ts` (`KeyW` live movement down Aisle 2), [`02-main-shopping-aisle.png`](../screenshots/02-main-shopping-aisle.png) |
| 4 | Collision detection prevents movement through obstacles | **VERIFIED** | `collisionWorld.test.ts` (3/3 Vitest) + `tests/e2e/full_journey.spec.ts` (gondola collision stop) |
| 5 | Individual products can be selected | **VERIFIED** | Per-instance `InstancedMesh` raycast + hover outline in [`06-product-closeup.png`](../screenshots/06-product-closeup.png) & `full_journey.spec.ts` |
| 6 | A single click displays product information | **VERIFIED** | `clickDisambiguator.test.ts` + `full_journey.spec.ts` + [`09-product-detail-drawer.png`](../screenshots/09-product-detail-drawer.png) |
| 7 | A double click adds exactly one unit to the cart | **VERIFIED** | `clickDisambiguator.test.ts` + `full_journey.spec.ts` (`cart-badge-count === "1"`, detail drawer stays hidden) |
| 8 | The product visibly moves from the shelf into the physical cart | **VERIFIED** | `FlightTransferLayer.tsx` (680ms 3D cubic-Bezier textured GLB transfer) verified active & settling in `full_journey.spec.ts` |
| 9 | The cart follows the customer | **VERIFIED** | `PhysicalShoppingCart.tsx` (camera-coupled with spring-damped yaw lag) visible across `01`..`08` screenshots |
| 10 | Products remain visible inside the cart | **VERIFIED** | `cartPacker.test.ts` (zero AABB overlap) + [`07-filled-shopping-cart.png`](../screenshots/07-filled-shopping-cart.png) (6 packed items inside wire basket) |
| 11 | Quantities can be changed | **VERIFIED** | `full_journey.spec.ts` (incrementing `DRY-MLK-007` 1→2 updates badge & line total `$7.78`) |
| 12 | Products can be removed | **VERIFIED** | `full_journey.spec.ts` (removing `PRD-APL-001` updates logical cart, totals & 3D trolley immediately) |
| 13 | Shopping totals remain accurate | **VERIFIED** | `pricing.test.ts` (cents math), `ImmersiveMartApiIntegrationTests` (`BigDecimal` server authority), `full_journey.spec.ts` |
| 14 | Cart state persists as designed | **VERIFIED** | `full_journey.spec.ts` (`page.reload()` restores PostgreSQL-backed session cart `2 items / $7.78`) |
| 15 | Product search and categories work | **VERIFIED** | `ImmersiveMartApiIntegrationTests` + `full_journey.spec.ts` (category filter, keyword search, 3D shelf locator) |
| 16 | Inventory validation works | **VERIFIED** | `ImmersiveMartApiIntegrationTests` (`409 Conflict`) + `full_journey.spec.ts` (blocks exceeding `SNK-ALM-034` stock limit) |
| 17 | Checkout works with simulated payment | **VERIFIED** | `SimulatedPaymentProvider` + `ImmersiveMartApiIntegrationTests` (capture + `DECLINE_TEST` rollback + idempotency) + `full_journey.spec.ts` |
| 18 | Order confirmation is generated | **VERIFIED** | `full_journey.spec.ts` (`IM-2026-...` reference verified) + [`10-order-confirmation.png`](../screenshots/10-order-confirmation.png) |
| 19 | Administration features work | **VERIFIED** | `ImmersiveMartApiIntegrationTests` (`401`/`200` RBAC) + `full_journey.spec.ts` (`/admin` login, orders, restock) + [`11-admin-dashboard.png`](../screenshots/11-admin-dashboard.png) |
| 20 | Backend records are persisted | **VERIFIED** | Real PostgreSQL 16 + Flyway V1/V2 (`orders`, `order_items`, `shopping_carts`, `inventory`, `admin_audit_log`) |
| 21 | All required tests pass | **VERIFIED** | Harness 7/7, Vitest 10/10, Spring Boot 4/4, Playwright Visual 2/2, E2E/A11y 1/1, Perf 1/1 |
| 22 | Browser visual QA is completed | **VERIFIED** | All 11 `1440×900` PNG screenshots captured & visually inspected via image reads (`docs/screenshots/01..11.png`) |
| 23 | Security review is completed | **VERIFIED** | Independent `security-engineer` audit + all High/Medium remediations verified in [`SECURITY_REPORT.md`](./SECURITY_REPORT.md) |
| 24 | Performance measurements are recorded | **VERIFIED** | Real measured Low/Med/High/Ultra & API benchmarks documented in [`PERFORMANCE_REPORT.md`](./PERFORMANCE_REPORT.md) & `.mission/reports/performance.json` |
| 25 | A clean installation succeeds | **VERIFIED** | Clean `docker compose up -d --build` healthy startup + containerized Playwright smoke test (Phase 9) |
| 26 | Recovery after simulated interruption is verified | **VERIFIED** | `engineering/tests/test_harness_and_recovery.py` (7/7 PASS: crash recovery, 429/quota retry, lock protection) |
| 27 | Source code and documentation are complete | **VERIFIED** | Monorepo, `.blend`/GLB assets, tests, harness, OpenAPI, handover manuals, Git tag `v1.0.0`, `immersive-mart-release.zip` |
