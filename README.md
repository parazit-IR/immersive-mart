# ImmersiveMart — Verdant Market 3D Grocery Shopping Platform

ImmersiveMart is a production-oriented, browser-based **photorealistic 3D grocery shopping platform** combining Three.js / React Three Fiber architectural rendering with a Java 21 Spring Boot 3.4 + PostgreSQL 16 e-commerce modular monolith.

![Store Entrance](docs/screenshots/01-store-entrance.png)
![Main Shopping Aisle](docs/screenshots/02-main-shopping-aisle.png)
![Filled Physical 3D Shopping Trolley](docs/screenshots/07-filled-shopping-cart.png)

## Key Capabilities
- **Photorealistic 3D Supermarket (`28m × 32m × 4.6m`)**: Entrance sliding glass storefront, shopping cart corral, fresh produce wooden islands, 4 double-sided gondola rows (5 navigable aisles), illuminated multi-deck dairy wall, glass-door beverage/frozen coolers, 3 checkout lanes, and honed terrazzo reflections.
- **36 Distinct Purchasable SKUs & ~3,500+ Instanced Shelf Items**: 12 sculpted Blender 5.3.0 packaging GLB archetypes + 36 high-DPI branded product labels rendered efficiently via Three.js `InstancedMesh`.
- **Realistic Product Interactions**:
  - **Hover**: Highlights only the single hovered product instance and displays brand, name, live price, discount, and stock.
  - **Single-Click**: Opens the Product Detail Drawer featuring an interactive 360° rotatable 3D product inspector, ingredients, nutrition/dimensions, quantity stepper, and **Add to Trolley**.
  - **Double-Click**: Debounced (`220ms`) to add **exactly 1 unit** and animate the actual 3D product along a smooth cubic-Bezier arc from the shelf directly into the physical metal trolley.
- **Physical 3D Shopping Trolley**: Moves and turns smoothly in front of the shopper with deterministic collision-aware 3D basket bin-packing synchronized strictly with the PostgreSQL-persisted cart.
- **Complete E-Commerce & Administration**: Search (`Ctrl+K`), category/price/stock filters, 3D shelf waypoint locator beacon, server-authoritative `BigDecimal` pricing & discounts, `Idempotency-Key` checkout with extensible `SimulatedPaymentProvider`, order confirmation (`IM-YYYY-XXXXXXXXXX`), and RBAC-protected `/admin` portal.
- **Autonomous Engineering Harness**: 16 native Antigravity custom subagents, 7 workflow skills, lifecycle hooks, atomic mission state machine, and external quota/crash recovery supervisor.

## Quick Start (Docker Compose — Recommended)

```bash
# Optional: copy .env.example to .env to customize credentials
docker compose up -d --build
docker compose ps
```

Once all containers (`postgres`, `backend`, `web`) report `healthy`:
- **3D Supermarket**: `http://localhost:3000`
- **Store Administration (`/admin`)**: `http://localhost:3000/admin` (local dev default: `storeadmin` / `VerdantAdmin!2026`; override via `IMMERSIVEMART_ADMIN_USERNAME` / `IMMERSIVEMART_ADMIN_PASSWORD`)
- **OpenAPI / Swagger UI**: `http://localhost:8080/swagger-ui.html`

Stop services:
```bash
docker compose down
```

## Local Development

```bash
# 1. Start PostgreSQL 16
docker compose up -d postgres

# 2. Install frontend workspace dependencies
npm install

# 3. Start Spring Boot backend (Terminal 1)
SPRING_PROFILES_ACTIVE=dev mvn -B -s apps/backend/.mvn/settings.xml -f apps/backend/pom.xml spring-boot:run

# 4. Start Vite frontend (Terminal 2)
npm run dev
```

## Verification & Quality Gates

```bash
make test-harness   # Python autonomous harness & crash/quota recovery simulation tests
make test-unit      # Vitest unit tests (pricing cents, collision world, 3D cart packer, click disambiguator)
make test-backend   # JUnit 5 + Spring Boot PostgreSQL integration & security tests
make test-e2e       # Playwright full-stack E2E & WCAG accessibility suite
make visual-qa      # Capture all 8 required 3D viewpoints + UI screenshots
make perf           # Benchmark Low/Medium/High/Ultra WebGL & API metrics
make ci             # Run all CI quality gates
```

## Architecture & Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) & [ADRs](./docs/decisions/)
- [REST API Reference](./docs/api/API_REFERENCE.md) & [OpenAPI Spec](./docs/api/openapi.json)
- [Database Schema & Migrations](./docs/database/DATABASE.md)
- [Installation & Deployment](./docs/handover/INSTALLATION_AND_DEPLOYMENT.md)
- [Development & 3D Asset Pipeline](./docs/handover/DEVELOPMENT_AND_ASSET_PIPELINE.md)
- [Customer User Guide & Admin Manual](./docs/handover/USER_AND_ADMIN_GUIDE.md)
- [Autonomous Recovery & Operations](./docs/handover/RECOVERY_AND_OPERATIONS.md)
- [Known Limitations & Future Roadmap](./docs/handover/KNOWN_LIMITATIONS_AND_FUTURE_ROADMAP.md)
- [QA Report](./docs/testing/QA_REPORT.md) · [Performance Report](./docs/testing/PERFORMANCE_REPORT.md) · [Security Report](./docs/testing/SECURITY_REPORT.md) · [27-Item Acceptance Checklist](./docs/testing/ACCEPTANCE_CHECKLIST.md)
- [Asset License Inventory](./assets/licenses/ASSET_LICENSES.md)
