# ImmersiveMart — REST API Reference

- **Base URL**: `/api/v1` (proxied on `:3000` in Docker / `:5173` & `:4173` in Vite dev/preview; direct backend `:8080`)
- **OpenAPI 3.1 Specification**: Exported live to [`openapi.json`](./openapi.json) (Swagger UI at `/swagger-ui.html`)
- **Error Format**: RFC 7807 `application/problem+json` (`ProblemDetail`)

## Public Customer Endpoints

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | List all 6 supermarket categories ordered for display |
| `GET` | `/api/v1/products` | Search & filter products (`q`, `category`, `minPrice`, `maxPrice`, `inStockOnly`, `discountedOnly`, `sort=price-asc\|price-desc\|discount\|name`) |
| `GET` | `/api/v1/products/{sku}` | Fetch full SKU detail including live inventory & effective discounted price |
| `GET` | `/api/v1/store-layout` | Fetch hydrated categories, 15 3D fixtures, shelf placements, and 36 products for the 3D scene |
| `GET` | `/api/v1/inventory` | List live stock status across all SKUs |
| `GET` | `/api/v1/inventory/{sku}` | Check available stock for a single SKU |
| `GET` | `/api/v1/carts/{sessionToken}` | Fetch or initialize a PostgreSQL-persisted shopping cart with server-computed totals |
| `POST` | `/api/v1/carts/{sessionToken}/items` | Add `{ "sku", "quantity" }` after validating live inventory (`409` on insufficient stock) |
| `PATCH` | `/api/v1/carts/{sessionToken}/items/{sku}` | Update line quantity (`0` removes line) after stock validation |
| `DELETE` | `/api/v1/carts/{sessionToken}/items/{sku}` | Remove SKU from cart |
| `DELETE` | `/api/v1/carts/{sessionToken}` | Clear all cart items |
| `POST` | `/api/v1/checkout` | **Requires `Idempotency-Key` header.** Server computes prices/discounts/delivery fees (`BigDecimal`), executes `SimulatedPaymentProvider`, atomically deducts stock, persists `IM-YYYY-XXXXXX` order, and clears cart. Replays with the same key return the original order safely. |
| `GET` | `/api/v1/orders/{orderReference}` | Fetch persisted order confirmation by reference |
| `GET` | `/actuator/health` | Service liveness & database health probe |

## Protected Administration Endpoints (`HTTP Basic`, `ROLE_ADMIN`)
Configured via `IMMERSIVEMART_ADMIN_USERNAME` and `IMMERSIVEMART_ADMIN_PASSWORD`. Unauthenticated requests receive `401 Unauthorized`.

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/admin/me` | Verify administrator session |
| `GET` | `/api/v1/admin/orders` | List all persisted customer orders (newest first) |
| `POST` | `/api/v1/admin/products` | Create a new SKU + initial inventory record |
| `PUT` | `/api/v1/admin/products/{sku}` | Update product metadata, unit price, discount %, or active availability |
| `PUT` | `/api/v1/admin/inventory/{sku}` | Adjust `quantityOnHand` stock count |
| `PUT` | `/api/v1/admin/placements` | Reassign a SKU's 3D fixture, side, shelf tier, slot, facings, and depth count |
