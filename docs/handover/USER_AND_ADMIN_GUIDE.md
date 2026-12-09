# ImmersiveMart — Customer User Guide & Store Administrator Manual

## Part 1: Customer Shopping Guide

### Navigating the 3D Supermarket
- **Desktop Walk**: `W` / `A` / `S` / `D` or `Arrow Keys` (hold `Shift` for brisk walking).
- **Camera Look**:
  - **Free-Cursor Mode (default)**: Drag with left or right mouse button (or press `Q` / `E`) to rotate camera while clicking products freely.
  - **Immersion Pointer Lock**: Click **FP Look** in the top-right bar to lock mouse look with a center reticle; press `Esc` at any time to release.
- **Mobile & Accessibility**: Use the on-screen virtual movement joystick (bottom-left) and look touch pad (bottom-right), or jump directly between departments using the bottom **Aisle Quick-Navigation Bar** (`Entrance`, `Fresh Produce`, `Aisle 1`, `Aisle 2`, `Aisle 3`, `Dairy & Chilled`, `Coolers & Frozen`, `Checkout`) and **Reset Position** button.

### Interacting with Products & Your 3D Shopping Trolley
- **Hover**: Point at any product on a shelf, produce crate, or glass cooler to highlight that specific unit and see its brand, name, price, discount, and stock count.
- **Single-Click**: Opens the **Product Detail Drawer** with an interactive 360° rotatable 3D preview, packaging photo, full ingredients, dimensions, stock badge, quantity stepper, and **Add to Trolley**.
- **Double-Click**: Immediately lifts **1 unit** from the shelf and animates it along a 3D arc directly into your physical metal shopping trolley in front of you.
- **Search & Store Locator (`Ctrl+K`)**: Filter all 36 SKUs by keyword, department, max price, availability, on-sale status, or sort order. Click **Locate** to activate a glowing 3D beacon over the item's shelf and guide your viewpoint there.
- **Cart & Express Checkout**: Click your trolley or the top-right **Cart Pill** to adjust quantities, remove items (immediately mirrored inside the 3D basket), and complete checkout with simulated payment to receive an `IM-YYYY-XXXXXX` order reference.

## Part 2: Store Administrator Guide (`/admin`)

1. Navigate to `/admin` (or click the shield icon in the top-right HUD).
2. Authenticate using the administrator credentials configured via `IMMERSIVEMART_ADMIN_USERNAME` and `IMMERSIVEMART_ADMIN_PASSWORD` (default local dev credentials are documented in `docker-compose.yml` / `.env.example`).
3. Available Management Tabs:
   - **Products & Pricing**: Edit unit prices, promotional discounts (`0–95%`), and active availability; server-computed effective prices update immediately.
   - **Inventory Stock**: View healthy/low/out-of-stock status and adjust `quantityOnHand` with optimistic concurrency safety.
   - **Shelf Assignments**: Reassign any SKU's 3D fixture, side, shelf tier (`0–3`), slot index, and facing count; the 3D supermarket layout updates dynamically on reload.
   - **Customer Orders**: Inspect all persisted customer orders, delivery methods, payment references, line items, and totals.
