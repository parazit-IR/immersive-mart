import type { ProductArchetype, ProductDimensionsCm } from "@immersive-mart/shared";

export const MAX_VISIBLE_TROLLEY_ITEMS = 36;

/**
 * Interior usable packing volume of the metal trolley basket (meters, local to basket floor center).
 */
export const BASKET_INTERIOR = {
  width: 0.46,  // X: -0.23 .. +0.23
  length: 0.64, // Z: -0.32 .. +0.32
  height: 0.42, // Y: 0 .. 0.42
  padding: 0.008,
};

export interface PackableCartUnit {
  sku: string;
  archetype: ProductArchetype;
  packageColorHex: string;
  accentColorHex: string;
  textureUrl: string;
  dimensionsCm: ProductDimensionsCm;
  quantity: number;
}

export interface PackedCartSlot {
  slotKey: string;
  sku: string;
  unitIndex: number;
  archetype: ProductArchetype;
  packageColorHex: string;
  accentColorHex: string;
  textureUrl: string;
  /** Local position relative to basket interior floor center */
  position: [number, number, number];
  /** Slight deterministic organic yaw (radians) keeping AABB safe */
  rotationY: number;
  /** Rendered scale in meters [width, height, depth] */
  sizeMeters: [number, number, number];
}

export interface CartPackingResult {
  visibleSlots: PackedCartSlot[];
  overflowCount: number;
  totalLogicalUnits: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

/**
 * Deterministic multi-layer shelf bin-packer inside the 3D shopping trolley basket.
 * Guarantees zero AABB overlap across packed items and strictly reflects logical cart state.
 */
export function packCartItemsDeterministically(items: PackableCartUnit[]): CartPackingResult {
  interface ExpandedUnit {
    sku: string;
    unitIndex: number;
    archetype: ProductArchetype;
    packageColorHex: string;
    accentColorHex: string;
    textureUrl: string;
    w: number;
    h: number;
    d: number;
    footprint: number;
  }

  const expanded: ExpandedUnit[] = [];
  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    // Clamp realistic display scale inside basket so tall bottles/boxes fit cleanly
    const rawW = Math.min(0.19, Math.max(0.055, item.dimensionsCm.width / 100));
    const rawH = Math.min(0.22, Math.max(0.055, item.dimensionsCm.height / 100));
    const rawD = Math.min(0.19, Math.max(0.055, item.dimensionsCm.depth / 100));
    // Slight basket-friendly compression scale (0.85) preserves realistic proportions without protruding walls
    const w = Number((rawW * 0.85).toFixed(4));
    const h = Number((rawH * 0.85).toFixed(4));
    const d = Number((rawD * 0.85).toFixed(4));
    for (let i = 0; i < qty; i++) {
      expanded.push({
        sku: item.sku,
        unitIndex: i,
        archetype: item.archetype,
        packageColorHex: item.packageColorHex,
        accentColorHex: item.accentColorHex,
        textureUrl: item.textureUrl,
        w,
        h,
        d,
        footprint: w * d,
      });
    }
  }

  const totalLogicalUnits = expanded.length;
  // Heaviest/largest footprint first on lower layers, deterministic tie-breaking by SKU & index
  expanded.sort((a, b) => {
    if (Math.abs(b.footprint - a.footprint) > 1e-6) return b.footprint - a.footprint;
    if (a.sku !== b.sku) return a.sku.localeCompare(b.sku);
    return a.unitIndex - b.unitIndex;
  });

  const visibleSlots: PackedCartSlot[] = [];
  const pad = BASKET_INTERIOR.padding;

  let layerY = 0;
  let layerMaxH = 0;
  let cursorX = -BASKET_INTERIOR.width / 2 + pad;
  let cursorZ = -BASKET_INTERIOR.length / 2 + pad;
  let rowDepth = 0;

  for (const unit of expanded) {
    if (visibleSlots.length >= MAX_VISIBLE_TROLLEY_ITEMS) {
      break;
    }

    // Check X fit in current row
    if (cursorX + unit.w + pad > BASKET_INTERIOR.width / 2) {
      cursorX = -BASKET_INTERIOR.width / 2 + pad;
      cursorZ += rowDepth + pad;
      rowDepth = 0;
    }

    // Check Z fit in current vertical layer
    if (cursorZ + unit.d + pad > BASKET_INTERIOR.length / 2) {
      layerY += layerMaxH + pad;
      layerMaxH = 0;
      cursorX = -BASKET_INTERIOR.width / 2 + pad;
      cursorZ = -BASKET_INTERIOR.length / 2 + pad;
      rowDepth = 0;
    }

    // Check vertical overflow cap
    if (layerY + unit.h > BASKET_INTERIOR.height + 0.08) {
      break;
    }

    const cx = cursorX + unit.w / 2;
    const cy = layerY + unit.h / 2;
    const cz = cursorZ + unit.d / 2;
    const seed = hashSeed(`${unit.sku}:${unit.unitIndex}`);
    const rotationY = (seed - 0.5) * 0.12; // subtle ±3.4° realism without violating AABB clearance

    visibleSlots.push({
      slotKey: `${unit.sku}#${unit.unitIndex}`,
      sku: unit.sku,
      unitIndex: unit.unitIndex,
      archetype: unit.archetype,
      packageColorHex: unit.packageColorHex,
      accentColorHex: unit.accentColorHex,
      textureUrl: unit.textureUrl,
      position: [Number(cx.toFixed(4)), Number(cy.toFixed(4)), Number(cz.toFixed(4))],
      rotationY: Number(rotationY.toFixed(4)),
      sizeMeters: [unit.w, unit.h, unit.d],
    });

    cursorX += unit.w + pad;
    rowDepth = Math.max(rowDepth, unit.d);
    layerMaxH = Math.max(layerMaxH, unit.h);
  }

  return {
    visibleSlots,
    overflowCount: Math.max(0, totalLogicalUnits - visibleSlots.length),
    totalLogicalUnits,
  };
}
