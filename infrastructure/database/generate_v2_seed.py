#!/usr/bin/env python3
"""Generate Flyway V2__seed_supermarket_layout_and_36_products.sql directly from packages/shared/src/catalogSeed.ts
so frontend and PostgreSQL backend share 100% identical fixtures, categories, 36 SKUs, and shelf placements."""
from __future__ import annotations

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SEED_TS = REPO_ROOT / "packages" / "shared" / "src" / "catalogSeed.ts"
OUT_SQL = REPO_ROOT / "apps" / "backend" / "src" / "main" / "resources" / "db" / "migration" / "V2__seed_supermarket_layout_and_36_products.sql"


def esc(val: str) -> str:
    return val.replace("'", "''")


def main() -> int:
    src = SEED_TS.read_text(encoding="utf-8")

    # Parse Categories
    cat_re = re.compile(
        r'\{\s*id:\s*(\d+),\s*slug:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*'
        r'departmentZone:\s*"([^"]+)",\s*aisleLabel:\s*"([^"]+)",\s*'
        r'displayOrder:\s*(\d+),\s*accentColor:\s*"([^"]+)"\s*\}'
    )
    cats = list(cat_re.finditer(src))

    # Parse Fixtures
    fix_re = re.compile(
        r'\{\s*fixtureCode:\s*"([^"]+)",\s*fixtureType:\s*"([^"]+)",\s*zoneName:\s*"([^"]+)",\s*'
        r'aisleNumber:\s*(-?\d+),\s*posX:\s*(-?[0-9.]+),\s*posY:\s*(-?[0-9.]+),\s*posZ:\s*(-?[0-9.]+),\s*'
        r'rotY:\s*([^,]+),\s*widthM:\s*([0-9.]+),\s*heightM:\s*([0-9.]+),\s*depthM:\s*([0-9.]+)\s*\}'
    )
    fixtures = list(fix_re.finditer(src))

    # Parse Products
    prod_re = re.compile(
        r'id:\s*(\d+),\s*sku:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*brand:\s*"([^"]+)",\s*'
        r'categorySlug:\s*"([^"]+)",\s*unitPrice:\s*([0-9.]+),\s*discountPercent:\s*([0-9.]+),\s*'
        r'description:\s*"([^"]+)",\s*'
        r'weightVolume:\s*"([^"]+)",\s*ingredients:\s*"([^"]+)",\s*'
        r'inventoryQuantity:\s*(\d+),\s*archetype:\s*"([^"]+)",\s*'
        r'packageColorHex:\s*"([^"]+)",\s*accentColorHex:\s*"([^"]+)",\s*'
        r'dimensionsCm:\s*\{\s*width:\s*([0-9.]+),\s*height:\s*([0-9.]+),\s*depth:\s*([0-9.]+)\s*\},\s*'
        r'fixtureCode:\s*"([^"]+)",\s*side:\s*"([^"]+)",\s*shelfLevel:\s*(\d+),\s*'
        r'slotIndex:\s*(\d+),\s*facings:\s*(\d+),\s*depthCount:\s*(\d+)',
        re.DOTALL,
    )
    prods = list(prod_re.finditer(src))

    if len(cats) != 6 or len(fixtures) < 14 or len(prods) != 36:
        raise RuntimeError(f"Unexpected seed counts: cats={len(cats)}, fixtures={len(fixtures)}, prods={len(prods)}")

    lines = [
        "-- ImmersiveMart V2 Seed Data: 6 Categories, 15 Store Fixtures, 36 Distinct SKUs, Inventory & Shelf Placements",
        "-- Generated deterministically from packages/shared/src/catalogSeed.ts",
        "",
        "INSERT INTO categories (slug, name, department_zone, aisle_label, display_order, accent_color) VALUES",
    ]
    cat_vals = []
    for m in cats:
        cat_vals.append(
            f"  ('{esc(m.group(2))}', '{esc(m.group(3))}', '{esc(m.group(4))}', '{esc(m.group(5))}', {m.group(6)}, '{esc(m.group(7))}')"
        )
    lines.append(",\n".join(cat_vals) + ";")
    lines.append("")

    lines.append("INSERT INTO store_fixtures (fixture_code, fixture_type, zone_name, aisle_number, pos_x, pos_y, pos_z, rot_y, width_m, height_m, depth_m) VALUES")
    fix_vals = []
    for m in fixtures:
        rot_raw = m.group(8).strip()
        rot_num = -1.5708 if "-Math.PI / 2" in rot_raw else (1.5708 if "Math.PI / 2" in rot_raw else float(rot_raw))
        fix_vals.append(
            f"  ('{esc(m.group(1))}', '{esc(m.group(2))}', '{esc(m.group(3))}', {m.group(4)}, {m.group(5)}, {m.group(6)}, {m.group(7)}, {rot_num:.4f}, {m.group(9)}, {m.group(10)}, {m.group(11)})"
        )
    lines.append(",\n".join(fix_vals) + ";")
    lines.append("")

    for m in prods:
        sku = esc(m.group(2))
        name = esc(m.group(3))
        brand = esc(m.group(4))
        cat_slug = esc(m.group(5))
        price = m.group(6)
        disc = m.group(7)
        desc = esc(m.group(8))
        weight = esc(m.group(9))
        ingr = esc(m.group(10))
        inv = m.group(11)
        arch = esc(m.group(12))
        pcol = esc(m.group(13))
        acol = esc(m.group(14))
        dw, dh, dd = m.group(15), m.group(16), m.group(17)
        fcode = esc(m.group(18))
        side = esc(m.group(19))
        slevel = m.group(20)
        sidx = m.group(21)
        facings = m.group(22)
        depth_c = m.group(23)

        lines.append(
            f"INSERT INTO products (sku, name, brand, category_id, unit_price, discount_percent, description, weight_volume, ingredients, image_url, model_url, texture_url, archetype, package_color_hex, accent_color_hex, dim_width_cm, dim_height_cm, dim_depth_cm, active) "
            f"VALUES ('{sku}', '{name}', '{brand}', (SELECT id FROM categories WHERE slug='{cat_slug}'), {price}, {disc}, '{desc}', '{weight}', '{ingr}', "
            f"'/assets/textures/products/{sku}.png', '/assets/models/products/{arch}.glb', '/assets/textures/products/{sku}.png', '{arch}', '{pcol}', '{acol}', {dw}, {dh}, {dd}, TRUE);"
        )
        lines.append(
            f"INSERT INTO inventory (product_id, quantity_on_hand, reserved_quantity, reorder_threshold, version) "
            f"VALUES ((SELECT id FROM products WHERE sku='{sku}'), {inv}, 0, 10, 0);"
        )
        lines.append(
            f"INSERT INTO shelf_placements (product_id, fixture_id, side, shelf_level, slot_index, facings, depth_count) "
            f"VALUES ((SELECT id FROM products WHERE sku='{sku}'), (SELECT id FROM store_fixtures WHERE fixture_code='{fcode}'), '{side}', {slevel}, {sidx}, {facings}, {depth_c});"
        )

    OUT_SQL.parent.mkdir(parents=True, exist_ok=True)
    OUT_SQL.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Generated {OUT_SQL} with {len(cats)} categories, {len(fixtures)} fixtures, and {len(prods)} products.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
