# Release Notes — ImmersiveMart v1.0.0

**Release Date**: 2026-12-08  
**Git Tag**: `v1.0.0`  
**Release Archive**: `immersive-mart-release.zip`

## Highlights
ImmersiveMart v1.0.0 delivers a complete, production-oriented cinematic 3D browser grocery shopping platform (**Verdant Market**) built end-to-end by an autonomous multi-agent engineering organization.

### 3D Supermarket & Cinematic Rendering
- **28m × 32m × 4.6m Flagship Store**: Entrance glass storefront, shopping cart corral, wooden fresh produce plaza, 4 double-sided gondola rows forming 5 navigable aisles, illuminated multi-deck dairy refrigerators, reflective glass-door beverage/frozen coolers, and 3 checkout lanes with POS screens and lane beacons.
- **Blender 5.3.0 Asset Pipeline**: 3 `.blend` source files and 17 exported GLB 2.0 models (12 distinct beveled/lathed/sculpted packaging archetypes, galvanized wire shopping trolley, and modular store fixtures) paired with procedural PBR terrazzo/birch/metal maps and 36 high-DPI branded packaging textures (`100%` original CC0/MIT licensed assets).
- **Graphics Quality Presets (`Low / Medium / High / Ultra`)**: Procedural interior supermarket HDRI (`PMREMGenerator`), honed terrazzo reflections (`MeshReflectorMaterial`), `ACESFilmicToneMapping`, half-res `N8AO` ambient occlusion, subtle `Bloom`, and adaptive DPR.

### Immersive Shopping & Physical 3D Trolley
- **First-Person & Mobile Navigation**: Smooth `WASD`/Arrow walking, drag-look & `Esc`-releasable Pointer Lock, touch virtual joystick & look pad, accessible aisle quick-jump directory, and deterministic swept capsule + forward-trolley collision detection (`StoreCollisionWorld`).
- **36 Distinct Purchasable SKUs (~3,500+ Instanced Shelf Items)**: Per-instance emerald hover outline + tooltip, `220ms`-debounced single-click 360° 3D Product Detail Drawer, and double-click adding exact quantity `1` with a `680ms` cubic-Bezier 3D shelf-to-cart flight animation.
- **Deterministic 3D Basket Packing**: Logical cart synced with PostgreSQL acts as single source of truth for the camera-coupled metal trolley, packing items collision-free across layers with graceful overflow handling.

### E-Commerce Backend, Security & Administration
- **Java 21 + Spring Boot 3.4.7 + PostgreSQL 16 + Flyway**: Catalog search/filters/sorting, live inventory with JPA `@Version` optimistic locking, session-persisted carts surviving page reload, server-authoritative `BigDecimal` pricing/discounts/delivery fees, `Idempotency-Key` checkout deduplication, extensible `PaymentGateway` (`SimulatedPaymentProvider`), anti-IDOR `X-Session-Token` order ownership enforcement, and RBAC-protected `/admin` portal with audit logging.

### Autonomous Engineering Harness & Recovery
- 16 native Antigravity custom subagents (`.agents/agents/*.md`), 7 operational workflow skills (`.agents/skills/*/SKILL.md`), lifecycle hooks (`.agents/hooks.json`), atomic 12-state task machine, structured tool adapters, and standalone recovery supervisor (`engineering/recovery/supervisor.py`) verified against simulated crashes and quota limits.
