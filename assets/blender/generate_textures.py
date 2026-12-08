#!/usr/bin/env python3
"""Generate procedural high-DPI PBR surface textures, 36 grocery packaging labels,
and the visual reference board swatch sheet using Pillow."""
from __future__ import annotations

import json
import math
import random
import re
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO_ROOT = Path(__file__).resolve().parents[2]
TEXTURES_DIR = REPO_ROOT / "assets" / "textures"
PUBLIC_TEXTURES_DIR = REPO_ROOT / "apps" / "web" / "public" / "assets" / "textures"
REF_DIR = REPO_ROOT / "assets" / "references"
CATALOG_TS = REPO_ROOT / "packages" / "shared" / "src" / "catalogSeed.ts"


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ]
        if bold
        else [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        ]
    )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def blend(c1: tuple[int, int, int], c2: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t),
    )


def luminance(rgb: tuple[int, int, int]) -> float:
    return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255.0


def generate_terrazzo_maps() -> None:
    size = 1024
    tiles = 4
    step = size // tiles
    rng = random.Random(101)

    albedo = Image.new("RGB", (size, size), (235, 230, 220))
    rough = Image.new("L", (size, size), 72)  # ~0.28 glossy honed terrazzo
    normal = Image.new("RGB", (size, size), (128, 128, 255))

    da = ImageDraw.Draw(albedo)
    dr = ImageDraw.Draw(rough)
    dn = ImageDraw.Draw(normal)

    # Subtle per-tile tonal variation
    for tx in range(tiles):
        for ty in range(tiles):
            v = rng.randint(-5, 5)
            col = (235 + v, 230 + v, 220 + v)
            da.rectangle([tx * step, ty * step, (tx + 1) * step, (ty + 1) * step], fill=col)

    # Terrazzo mineral aggregate chips (warm travertine, slate, ochre, white quartz)
    chip_palette = [
        (206, 195, 178),
        (178, 165, 146),
        (140, 145, 150),
        (246, 243, 237),
        (194, 162, 124),
        (115, 122, 118),
    ]
    for _ in range(3800):
        cx = rng.randint(0, size - 1)
        cy = rng.randint(0, size - 1)
        rad = rng.randint(2, 9)
        pts = []
        sides = rng.randint(4, 6)
        ang0 = rng.uniform(0, math.tau)
        for s in range(sides):
            ang = ang0 + (s / sides) * math.tau + rng.uniform(-0.25, 0.25)
            r = rad * rng.uniform(0.6, 1.15)
            pts.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r))
        c = rng.choice(chip_palette)
        da.polygon(pts, fill=c)
        dr.polygon(pts, fill=rng.randint(58, 92))

    # Crisp thin grout joints + normal bevels
    grout = (182, 176, 166)
    for i in range(tiles):
        pos = i * step
        da.line([(pos, 0), (pos, size)], fill=grout, width=4)
        da.line([(0, pos), (size, pos)], fill=grout, width=4)
        dr.line([(pos, 0), (pos, size)], fill=210, width=5)
        dr.line([(0, pos), (size, pos)], fill=210, width=5)
        # Bevel normals around grout lines
        dn.line([(pos - 2, 0), (pos - 2, size)], fill=(90, 128, 245), width=2)
        dn.line([(pos + 2, 0), (pos + 2, size)], fill=(166, 128, 245), width=2)
        dn.line([(0, pos - 2), (size, pos - 2)], fill=(128, 90, 245), width=2)
        dn.line([(0, pos + 2), (size, pos + 2)], fill=(128, 166, 245), width=2)

    albedo.save(TEXTURES_DIR / "terrazzo_albedo.png", optimize=True)
    rough.filter(ImageFilter.GaussianBlur(radius=0.6)).save(TEXTURES_DIR / "terrazzo_roughness.png", optimize=True)
    normal.filter(ImageFilter.GaussianBlur(radius=0.5)).save(TEXTURES_DIR / "terrazzo_normal.png", optimize=True)


def generate_birch_and_metal_maps() -> None:
    # Vertical architectural birch acoustic wall slats
    size = 1024
    img = Image.new("RGB", (size, size), (42, 36, 30))  # dark acoustic felt backing
    rough = Image.new("L", (size, size), 185)
    d = ImageDraw.Draw(img)
    dr = ImageDraw.Draw(rough)
    rng = random.Random(202)

    slats = 16
    pitch = size // slats
    slat_w = int(pitch * 0.72)
    for i in range(slats):
        x0 = i * pitch + 4
        x1 = x0 + slat_w
        tone = rng.randint(-10, 10)
        base = (206 + tone, 166 + tone, 118 + tone)
        d.rectangle([x0, 0, x1, size], fill=base)
        dr.rectangle([x0, 0, x1, size], fill=135)
        # Fine vertical grain streaks
        for g in range(18):
            gx = rng.randint(x0 + 2, x1 - 2)
            gc = blend(base, (150, 112, 72), rng.uniform(0.1, 0.35))
            d.line([(gx, 0), (gx, size)], fill=gc, width=1)
        # Highlight bevel
        d.line([(x0, 0), (x0, size)], fill=blend(base, (245, 232, 208), 0.3), width=2)
        d.line([(x1, 0), (x1, size)], fill=blend(base, (90, 62, 34), 0.35), width=2)

    img.save(TEXTURES_DIR / "birch_slats_albedo.png", optimize=True)
    rough.save(TEXTURES_DIR / "birch_slats_roughness.png", optimize=True)

    # Brushed stainless steel roughness map
    m = Image.new("L", (512, 512), 68)
    dm = ImageDraw.Draw(m)
    for y in range(512):
        val = 58 + rng.randint(0, 26)
        dm.line([(0, y), (512, y)], fill=val)
    m.save(TEXTURES_DIR / "brushed_metal_roughness.png", optimize=True)


def parse_products_from_seed() -> list[dict]:
    src = CATALOG_TS.read_text(encoding="utf-8")
    pattern = re.compile(
        r'sku:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*brand:\s*"([^"]+)",\s*'
        r'categorySlug:\s*"([^"]+)",\s*unitPrice:\s*([0-9.]+),\s*discountPercent:\s*([0-9.]+),.*?'
        r'weightVolume:\s*"([^"]+)",.*?'
        r'archetype:\s*"([^"]+)",\s*packageColorHex:\s*"([^"]+)",\s*accentColorHex:\s*"([^"]+)"',
        re.DOTALL,
    )
    items = []
    for m in pattern.finditer(src):
        items.append(
            {
                "sku": m.group(1),
                "name": m.group(2),
                "brand": m.group(3),
                "category": m.group(4),
                "price": float(m.group(5)),
                "discount": float(m.group(6)),
                "weight": m.group(7),
                "archetype": m.group(8),
                "color": m.group(9),
                "accent": m.group(10),
            }
        )
    if len(items) < 30:
        raise RuntimeError(f"Expected >=30 products in catalogSeed.ts, parsed {len(items)}")
    return items


def wrap_text(text: str, max_chars: int = 16) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        if len(cur) + len(w) + (1 if cur else 0) <= max_chars:
            cur = f"{cur} {w}".strip()
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines[:3]


def draw_product_label(prod: dict, out_path: Path) -> None:
    W, H = 512, 512
    base_rgb = hex_to_rgb(prod["color"])
    accent_rgb = hex_to_rgb(prod["accent"])
    is_dark = luminance(base_rgb) < 0.45
    fg = (252, 250, 245) if is_dark else (24, 24, 28)
    muted_fg = blend(fg, base_rgb, 0.25)

    img = Image.new("RGB", (W, H), base_rgb)
    d = ImageDraw.Draw(img)
    rng = random.Random(prod["sku"])

    arch = prod["archetype"]

    # Organic texture finish for fresh produce & artisanal bakery
    if arch in ("produce_round", "produce_bunch", "bakery_loaf"):
        for y in range(H):
            t = y / H
            c = blend(blend(base_rgb, (255, 248, 220), 0.14), blend(base_rgb, (25, 18, 12), 0.24), t)
            d.line([(0, y), (W, y)], fill=c)
        # Organic speckles / botanical variation
        for _ in range(950):
            x = rng.randint(0, W - 1)
            y = rng.randint(0, H - 1)
            r = rng.randint(1, 5)
            sp = blend(base_rgb, accent_rgb, rng.uniform(0.15, 0.55))
            d.ellipse([x - r, y - r, x + r, y + r], fill=sp)
        # Subtle organic farm sticker emblem in center for UI card clarity
        d.ellipse([166, 176, 346, 336], fill=(250, 247, 238), outline=accent_rgb, width=6)
        f_b = load_font(20, bold=True)
        f_n = load_font(18, bold=True)
        f_w = load_font(15, bold=False)
        d.text((256, 212), prod["brand"].upper()[:14], fill=(22, 78, 52), font=f_b, anchor="mm")
        lines = wrap_text(prod["name"], 14)
        for idx, ln in enumerate(lines[:2]):
            d.text((256, 248 + idx * 24), ln, fill=(30, 30, 32), font=f_n, anchor="mm")
        d.text((256, 304), prod["weight"], fill=(90, 90, 85), font=f_w, anchor="mm")
        img.save(out_path, optimize=True)
        return

    # Subtle vertical luxury gradient across packaging
    top_col = blend(base_rgb, (255, 255, 255), 0.08)
    bot_col = blend(base_rgb, (0, 0, 0), 0.16)
    for y in range(H):
        d.line([(0, y), (W, y)], fill=blend(top_col, bot_col, y / H))

    # Top accent band & fine pinstripe
    d.rectangle([0, 0, W, 64], fill=accent_rgb)
    d.rectangle([0, 64, W, 72], fill=blend(accent_rgb, (255, 255, 255), 0.4))

    # Brand crest bar
    band_fg = (24, 24, 28) if luminance(accent_rgb) > 0.5 else (252, 250, 245)
    f_brand = load_font(26, bold=True)
    f_title = load_font(34, bold=True)
    f_sub = load_font(22, bold=False)
    f_small = load_font(15, bold=False)
    f_micro = load_font(13, bold=True)

    d.text((W // 2, 32), prod["brand"].upper(), fill=band_fg, font=f_brand, anchor="mm")

    # Central cream/contrasting retail label plaque
    plaque = (250, 247, 240) if is_dark else (255, 255, 255)
    d.rounded_rectangle([38, 102, W - 38, 366], radius=22, fill=plaque, outline=accent_rgb, width=4)

    # Decorative geometric emblem representing category inside plaque
    cx, cy = W // 2, 162
    d.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=base_rgb, outline=accent_rgb, width=3)
    d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=accent_rgb)
    d.text((cx, cy), prod["brand"][:2].upper(), fill=band_fg, font=f_sub, anchor="mm")

    # Product Title lines (dark crisp ink on cream plaque)
    lines = wrap_text(prod["name"], 17)
    start_y = 224 if len(lines) <= 2 else 214
    for idx, ln in enumerate(lines):
        d.text((W // 2, start_y + idx * 38), ln, fill=(22, 24, 28), font=f_title, anchor="mm")

    # Category & net weight footer inside plaque
    d.line([(72, 326), (W - 72, 326)], fill=(215, 210, 200), width=2)
    d.text((W // 2, 346), f"{prod['weight']}  ·  VERDANT SELECT", fill=(85, 85, 90), font=f_small, anchor="mm")

    # Bottom footer strip: Nutrition badge + crisp simulated UPC barcode
    d.rectangle([0, 398, W, H], fill=blend(base_rgb, (0, 0, 0), 0.25))
    d.rounded_rectangle([36, 414, 248, 488], radius=10, fill=(248, 248, 246))
    d.text((52, 434), "NATURAL INGREDIENTS", fill=(30, 32, 36), font=f_micro)
    d.text((52, 456), f"SKU: {prod['sku']}", fill=(95, 95, 100), font=f_micro)
    d.text((52, 474), "VERDANT MARKET QUALITY", fill=(22, 101, 52), font=f_micro)

    # Barcode block
    d.rounded_rectangle([272, 414, W - 36, 488], radius=10, fill=(255, 255, 255))
    bx = 292
    for bit_idx in range(44):
        bw = 2 if (hash(f"{prod['sku']}:{bit_idx}") % 3) else 4
        if bx + bw < W - 52:
            if bit_idx % 2 == 0:
                d.rectangle([bx, 424, bx + bw, 466], fill=(18, 18, 22))
            bx += bw + 2
    d.text((374, 477), f"0 {prod['sku'].replace('-', ' ')}", fill=(30, 30, 34), font=f_micro, anchor="mm")

    # Discount ribbon if on promotion
    if prod["discount"] > 0:
        d.rounded_rectangle([W - 156, 78, W - 20, 114], radius=10, fill=(217, 119, 6), outline=(254, 243, 199), width=2)
        d.text((W - 88, 96), f"SAVE {int(prod['discount'])}%", fill=(255, 255, 255), font=f_micro, anchor="mm")

    img.save(out_path, optimize=True)


def generate_visual_reference_board() -> None:
    REF_DIR.mkdir(parents=True, exist_ok=True)
    W, H = 1400, 760
    img = Image.new("RGB", (W, H), (22, 24, 28))
    d = ImageDraw.Draw(img)
    f_h = load_font(36, bold=True)
    f_s = load_font(18, bold=False)
    f_l = load_font(16, bold=True)

    d.text((48, 38), "VERDANT MARKET · IMMERSIVEMART VISUAL REFERENCE BOARD", fill=(245, 242, 236), font=f_h)
    d.text((48, 86), "Architectural Palette, PBR Material Swatches & Lighting Temperature Targets", fill=(168, 162, 158), font=f_s)

    swatches = [
        ("Terrazzo Floor", "#EBE6DC", "Rough 0.28 · Honed"),
        ("Birch Acoustic Slats", "#C8A06E", "Rough 0.58 · Matte"),
        ("Gondola Obsidian Steel", "#262A31", "Metal 0.72 · Satin"),
        ("Stainless Dairy Trim", "#DCE2E8", "Metal 0.88 · Brushed"),
        ("Produce European Oak", "#A26F3E", "Rough 0.56 · Oiled"),
        ("Verdant Brand Emerald", "#15803D", "Accent · Signage"),
        ("3800K Aisle Linear LED", "#FFF4E0", "Primary Ceiling"),
        ("5200K Chilled Cooler LED", "#E6F4FF", "Dairy & Frozen"),
    ]
    for idx, (name, hx, desc) in enumerate(swatches):
        col = idx % 4
        row = idx // 4
        x0 = 48 + col * 332
        y0 = 148 + row * 280
        d.rounded_rectangle([x0, y0, x0 + 306, y0 + 244], radius=16, fill=(32, 35, 41), outline=(64, 68, 76), width=2)
        d.rounded_rectangle([x0 + 14, y0 + 14, x0 + 292, y0 + 162], radius=10, fill=hex_to_rgb(hx))
        d.text((x0 + 18, y0 + 178), name, fill=(245, 245, 244), font=f_l)
        d.text((x0 + 18, y0 + 204), f"{hx}  ·  {desc}", fill=(168, 162, 158), font=load_font(14))

    img.save(REF_DIR / "visual_reference_board.png", optimize=True)


def main() -> int:
    (TEXTURES_DIR / "products").mkdir(parents=True, exist_ok=True)
    generate_terrazzo_maps()
    generate_birch_and_metal_maps()
    generate_visual_reference_board()

    products = parse_products_from_seed()
    for p in products:
        draw_product_label(p, TEXTURES_DIR / "products" / f"{p['sku']}.png")

    # Sync textures into apps/web/public/assets/textures for Vite & Nginx serving
    if PUBLIC_TEXTURES_DIR.exists():
        shutil.rmtree(PUBLIC_TEXTURES_DIR)
    shutil.copytree(TEXTURES_DIR, PUBLIC_TEXTURES_DIR)
    print(f"Generated PBR surface maps, visual reference board, and {len(products)} product packaging textures.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
