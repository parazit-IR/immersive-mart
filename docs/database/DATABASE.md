# ImmersiveMart — Database Architecture & Migrations (`PostgreSQL 16 + Flyway`)

## 1. Schema Overview & ERD

```mermaid
erDiagram
    categories ||--o{ products : classifies
    products ||--|| inventory : tracks
    products ||--o| shelf_placements : placed_on
    store_fixtures ||--o{ shelf_placements : hosts
    shopping_carts ||--o{ shopping_cart_items : contains
    products ||--o{ shopping_cart_items : referenced_by
    orders ||--o{ order_items : contains
    products ||--o{ order_items : purchased_as
```

## 2. Tables, Integrity Constraints & Indexes (`V1__initial_schema.sql`)
- **`categories`**: 6 grocery departments (`slug` UNIQUE, `department_zone`, `aisle_label`, `display_order`, `accent_color`).
- **`products`**: 36 distinct purchasable SKUs (`sku` UNIQUE, `unit_price NUMERIC(10,2) CHECK >= 0`, `discount_percent NUMERIC(5,2) CHECK 0..100`, `dim_*_cm > 0`, `active BOOLEAN`). Indexed on `category_id`, `active`, and `LOWER(name)`.
- **`inventory`**: 1:1 with `products` (`quantity_on_hand >= 0`, `reserved_quantity >= 0`, `version BIGINT` for JPA `@Version` optimistic concurrency protection against overselling).
- **`store_fixtures`**: 15 physical 3D store fixtures (`fixture_code` UNIQUE, coordinates `pos_x/y/z`, `rot_y`, `width_m/height_m/depth_m`).
- **`shelf_placements`**: Maps each SKU to its fixture, side (`left`/`right`/`front`), shelf tier (`0..3`), slot index, facing columns, and depth rows.
- **`shopping_carts` & `shopping_cart_items`**: Session-persisted carts (`session_token` UNIQUE, `UNIQUE(cart_id, product_id)`, `quantity > 0`) surviving browser reloads.
- **`orders` & `order_items`**: Immutable purchase records (`order_reference` UNIQUE, `idempotency_key` UNIQUE preventing duplicate checkouts, `BigDecimal` authoritative totals & line snapshots).
- **`admin_audit_log`**: Records every administrative product, price, inventory, and shelf assignment change with actor and timestamp.

## 3. Seed Data (`V2__seed_supermarket_layout_and_36_products.sql`)
Generated deterministically via `python3 infrastructure/database/generate_v2_seed.py` from `packages/shared/src/catalogSeed.ts`, seeding:
- **6 Categories**: Fresh Produce, Dairy & Eggs, Beverages, Pantry & Pasta, Breakfast & Bakery, Snacks & Frozen.
- **15 Store Fixtures**: 4 double-sided Gondolas (`GON-1..4`), 2 Produce Islands (`PRD-1..2`), 3 Refrigerated Dairy Cabinets (`DRY-1..3`), 2 Glass-Door Beverage/Frozen Coolers (`FRZ-1..2`), 3 Checkout Stations (`CHK-1..3`), 1 Cart Corral (`CRT-1`).
- **36 Distinct SKUs** with realistic descriptions, ingredients, dimensions, pricing, promotional discounts, inventory counts, and shelf placements (~750+ rendered instanced items across the store).

## 4. Transaction & Concurrency Strategy
- JPA `ddl-auto: validate` guarantees Hibernate strictly validates against Flyway-managed schema.
- Checkout runs inside a single Spring `@Transactional` boundary: idempotency lookup -> stock validation -> `PaymentGateway` authorization -> `@Version`-protected inventory deduction -> order persistence -> cart clearing. Payment declines roll back cleanly without modifying inventory.
