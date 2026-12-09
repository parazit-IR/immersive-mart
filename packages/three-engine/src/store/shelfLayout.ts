import type { Product, ShelfInstance, ShelfPlacement, StoreFixture } from "@immersive-mart/shared";

export interface ShelfPriceTagAnchor {
  id: string;
  sku: string;
  productName: string;
  brand: string;
  effectivePrice: number;
  discountPercent: number;
  position: [number, number, number];
  rotationY: number;
}

export interface GeneratedShelfLayout {
  instances: ShelfInstance[];
  priceTags: ShelfPriceTagAnchor[];
  skuFocusPoints: Record<string, { position: [number, number, number]; lookFrom: [number, number, number]; yaw: number }>;
}

const GONDOLA_SHELF_HEIGHTS = [0.34, 0.78, 1.22, 1.66];
const FRIDGE_SHELF_HEIGHTS = [0.38, 0.84, 1.30, 1.74];

export function generateShelfInstances(
  fixtures: StoreFixture[],
  placements: ShelfPlacement[],
  products: Product[]
): GeneratedShelfLayout {
  const fixtureMap = new Map(fixtures.map((f) => [f.fixtureCode, f]));
  const productMap = new Map(products.map((p) => [p.sku, p]));

  const instances: ShelfInstance[] = [];
  const priceTags: ShelfPriceTagAnchor[] = [];
  const skuFocusPoints: GeneratedShelfLayout["skuFocusPoints"] = {};

  // Expand primary placements with abundant department-matched visual merchandising bays
  // so every gondola tier, dairy cooler deck, and glass freezer shelf looks richly stocked
  // while preserving the exact 36 unique purchasable SKUs.
  const occupiedKeys = new Set<string>(
    placements.map((p) => `${p.fixtureCode}|${p.side}|${p.shelfLevel}|${p.slotIndex}`)
  );
  const expandedPlacements: ShelfPlacement[] = [...placements];

  const byCategory = (slugs: string[]) =>
    products.filter((p) => slugs.includes(p.categorySlug));

  const departmentPools: Record<string, Product[]> = {
    "GON-1": byCategory(["pantry-pasta", "breakfast-bakery"]),
    "GON-2": byCategory(["pantry-pasta", "breakfast-bakery"]),
    "GON-3": byCategory(["breakfast-bakery", "snacks-frozen"]),
    "GON-4": byCategory(["beverages", "snacks-frozen"]),
    "DRY-1": byCategory(["dairy-eggs"]),
    "DRY-2": byCategory(["dairy-eggs"]),
    "DRY-3": byCategory(["dairy-eggs"]),
    "FRZ-1": byCategory(["beverages"]),
    "FRZ-2": byCategory(["snacks-frozen", "beverages"]),
  };

  let synthId = 1000;
  for (const fixture of fixtures) {
    const pool = departmentPools[fixture.fixtureCode];
    if (!pool || pool.length === 0) continue;

    if (fixture.fixtureType === "gondola") {
      for (const side of ["left", "right"] as const) {
        for (let lvl = 0; lvl <= 3; lvl++) {
          for (let slot = 0; slot <= 2; slot++) {
            const key = `${fixture.fixtureCode}|${side}|${lvl}|${slot}`;
            if (occupiedKeys.has(key)) continue;
            occupiedKeys.add(key);
            const pick = pool[(synthId + lvl * 3 + slot) % pool.length];
            const facings = pick.dimensionsCm.width > 18 ? 4 : pick.dimensionsCm.width > 12 ? 5 : 6;
            expandedPlacements.push({
              id: synthId++,
              sku: pick.sku,
              fixtureCode: fixture.fixtureCode,
              side,
              shelfLevel: lvl,
              slotIndex: slot,
              facings,
              depthCount: 4,
            });
          }
        }
      }
    } else if (fixture.fixtureType === "dairy_fridge") {
      for (let lvl = 0; lvl <= 3; lvl++) {
        for (let slot = 0; slot <= 1; slot++) {
          const key = `${fixture.fixtureCode}|front|${lvl}|${slot}`;
          if (occupiedKeys.has(key)) continue;
          occupiedKeys.add(key);
          const pick = pool[(synthId + lvl * 2 + slot) % pool.length];
          const facings = pick.dimensionsCm.width > 18 ? 4 : 6;
          expandedPlacements.push({
            id: synthId++,
            sku: pick.sku,
            fixtureCode: fixture.fixtureCode,
            side: "front",
            shelfLevel: lvl,
            slotIndex: slot,
            facings,
            depthCount: 4,
          });
        }
      }
    } else if (fixture.fixtureType === "glass_freezer") {
      for (let lvl = 0; lvl <= 3; lvl++) {
        for (let slot = 0; slot <= 2; slot++) {
          const key = `${fixture.fixtureCode}|front|${lvl}|${slot}`;
          if (occupiedKeys.has(key)) continue;
          occupiedKeys.add(key);
          const pick = pool[(synthId + lvl * 3 + slot) % pool.length];
          const facings = pick.dimensionsCm.width > 18 ? 4 : 6;
          expandedPlacements.push({
            id: synthId++,
            sku: pick.sku,
            fixtureCode: fixture.fixtureCode,
            side: "front",
            shelfLevel: lvl,
            slotIndex: slot,
            facings,
            depthCount: 4,
          });
        }
      }
    }
  }

  for (const pl of expandedPlacements) {
    const fixture = fixtureMap.get(pl.fixtureCode);
    const product = productMap.get(pl.sku);
    if (!fixture || !product) continue;

    const wM = Math.max(0.06, product.dimensionsCm.width / 100);
    const hM = Math.max(0.055, product.dimensionsCm.height / 100);
    const dM = Math.max(0.04, product.dimensionsCm.depth / 100);

    if (fixture.fixtureType === "produce_island") {
      // 3 angled crate slots along Z length of the wooden island
      const slotZSpan = (fixture.depthM - 0.5) / 3;
      const slotCenterZ = fixture.posZ - (fixture.depthM - 0.5) / 2 + slotZSpan * (pl.slotIndex + 0.5);
      const baseTopY = 0.88;
      const cols = pl.facings;
      const rows = pl.depthCount;
      const spanX = fixture.widthM - 0.45;
      const spanZ = slotZSpan - 0.16;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = fixture.posX - spanX / 2 + ((c + 0.5) / cols) * spanX;
          const pz = slotCenterZ - spanZ / 2 + ((r + 0.5) / rows) * spanZ;
          const py = baseTopY + hM / 2 + (r % 2 === 0 ? 0.01 : 0.025);
          const idx = r * cols + c;
          instances.push({
            instanceId: `${pl.sku}@${fixture.fixtureCode}#${idx}`,
            sku: pl.sku,
            fixtureCode: fixture.fixtureCode,
            aisleLabel: product.aisleLabel,
            shelfLevel: pl.shelfLevel,
            position: [Number(px.toFixed(4)), Number(py.toFixed(4)), Number(pz.toFixed(4))],
            rotation: [0, ((idx * 37) % 10) * 0.08, 0],
            scale: [wM, hM, dM],
            normal: [0, 1, 0],
            picked: false,
          });
        }
      }

      priceTags.push({
        id: `tag-${pl.sku}`,
        sku: pl.sku,
        productName: product.name,
        brand: product.brand,
        effectivePrice: product.effectivePrice,
        discountPercent: product.discountPercent,
        position: [fixture.posX, 1.12, slotCenterZ],
        rotationY: 0,
      });

      skuFocusPoints[pl.sku] = {
        position: [fixture.posX, 1.0, slotCenterZ],
        lookFrom: [fixture.posX + 2.0, 1.68, slotCenterZ + 1.4],
        yaw: 0.9,
      };
      continue;
    }

    if (fixture.fixtureType === "gondola") {
      const shelfY = GONDOLA_SHELF_HEIGHTS[Math.min(3, Math.max(0, pl.shelfLevel))];
      const dirX = pl.side === "right" ? 1 : -1;
      const rotY = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;

      const usableDepthZ = fixture.depthM - 0.6;
      const slotSpanZ = usableDepthZ / 3;
      const slotCenterZ = fixture.posZ - usableDepthZ / 2 + slotSpanZ * (pl.slotIndex + 0.5);

      const cols = pl.facings;
      const rows = pl.depthCount;
      const facingStepZ = Math.min(wM + 0.035, (slotSpanZ - 0.16) / Math.max(1, cols));
      const depthStepX = Math.min(dM + 0.02, 0.105);
      const frontEdgeX = fixture.posX + dirX * (fixture.widthM / 2 - 0.08);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const zOffset = (c - (cols - 1) / 2) * facingStepZ;
          const px = frontEdgeX - dirX * (dM / 2 + r * depthStepX);
          const py = shelfY + 0.02 + hM / 2;
          const pz = slotCenterZ + zOffset;
          const idx = r * cols + c;
          instances.push({
            instanceId: `${pl.sku}@${fixture.fixtureCode}-${pl.side}-L${pl.shelfLevel}-S${pl.slotIndex}#${idx}`,
            sku: pl.sku,
            fixtureCode: fixture.fixtureCode,
            aisleLabel: product.aisleLabel,
            shelfLevel: pl.shelfLevel,
            position: [Number(px.toFixed(4)), Number(py.toFixed(4)), Number(pz.toFixed(4))],
            rotation: [0, rotY, 0],
            scale: [wM, hM, dM],
            normal: [dirX, 0, 0],
            picked: false,
          });
        }
      }

      priceTags.push({
        id: `tag-${pl.id}-${pl.sku}`,
        sku: pl.sku,
        productName: product.name,
        brand: product.brand,
        effectivePrice: product.effectivePrice,
        discountPercent: product.discountPercent,
        position: [fixture.posX + dirX * (fixture.widthM / 2 + 0.015), shelfY - 0.01, slotCenterZ],
        rotationY: rotY,
      });

      if (!skuFocusPoints[pl.sku]) {
        skuFocusPoints[pl.sku] = {
          position: [frontEdgeX, shelfY + hM / 2, slotCenterZ],
          lookFrom: [fixture.posX + dirX * 1.9, 1.68, slotCenterZ],
          yaw: dirX > 0 ? Math.PI / 2 : -Math.PI / 2,
        };
      }
      continue;
    }

    if (fixture.fixtureType === "dairy_fridge") {
      // Back wall refrigerators facing +Z
      const shelfY = FRIDGE_SHELF_HEIGHTS[Math.min(3, Math.max(0, pl.shelfLevel))];
      const usableWidthX = fixture.widthM - 0.5;
      const slotSpanX = usableWidthX / 2;
      const slotCenterX = fixture.posX - usableWidthX / 2 + slotSpanX * ((pl.slotIndex % 2) + 0.5);

      const cols = pl.facings;
      const rows = pl.depthCount;
      const facingStepX = Math.min(wM + 0.035, (slotSpanX - 0.16) / Math.max(1, cols));
      const depthStepZ = Math.min(dM + 0.02, 0.12);
      const frontEdgeZ = fixture.posZ + fixture.depthM / 2 - 0.12;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const xOffset = (c - (cols - 1) / 2) * facingStepX;
          const px = slotCenterX + xOffset;
          const py = shelfY + 0.02 + hM / 2;
          const pz = frontEdgeZ - (dM / 2 + r * depthStepZ);
          const idx = r * cols + c;
          instances.push({
            instanceId: `${pl.sku}@${fixture.fixtureCode}-L${pl.shelfLevel}-S${pl.slotIndex}#${idx}`,
            sku: pl.sku,
            fixtureCode: fixture.fixtureCode,
            aisleLabel: product.aisleLabel,
            shelfLevel: pl.shelfLevel,
            position: [Number(px.toFixed(4)), Number(py.toFixed(4)), Number(pz.toFixed(4))],
            rotation: [0, 0, 0],
            scale: [wM, hM, dM],
            normal: [0, 0, 1],
            picked: false,
          });
        }
      }

      priceTags.push({
        id: `tag-${pl.id}-${pl.sku}`,
        sku: pl.sku,
        productName: product.name,
        brand: product.brand,
        effectivePrice: product.effectivePrice,
        discountPercent: product.discountPercent,
        position: [slotCenterX, shelfY - 0.01, fixture.posZ + fixture.depthM / 2 + 0.02],
        rotationY: 0,
      });

      if (!skuFocusPoints[pl.sku]) {
        skuFocusPoints[pl.sku] = {
          position: [slotCenterX, shelfY + hM / 2, frontEdgeZ],
          lookFrom: [slotCenterX, 1.68, fixture.posZ + 2.4],
          yaw: 0,
        };
      }
      continue;
    }

    if (fixture.fixtureType === "glass_freezer") {
      // East wall coolers/freezers facing -X
      const shelfY = FRIDGE_SHELF_HEIGHTS[Math.min(3, Math.max(0, pl.shelfLevel))];
      const usableZ = fixture.widthM - 0.6;
      const slotSpanZ = usableZ / 3;
      const slotCenterZ = fixture.posZ - usableZ / 2 + slotSpanZ * ((pl.slotIndex % 3) + 0.5);

      const cols = pl.facings;
      const rows = pl.depthCount;
      const facingStepZ = Math.min(wM + 0.03, (slotSpanZ - 0.14) / Math.max(1, cols));
      const depthStepX = Math.min(dM + 0.02, 0.11);
      const frontEdgeX = fixture.posX - fixture.depthM / 2 + 0.15;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const zOffset = (c - (cols - 1) / 2) * facingStepZ;
          const px = frontEdgeX + (dM / 2 + r * depthStepX);
          const py = shelfY + 0.02 + hM / 2;
          const pz = slotCenterZ + zOffset;
          const idx = r * cols + c;
          instances.push({
            instanceId: `${pl.sku}@${fixture.fixtureCode}-L${pl.shelfLevel}-S${pl.slotIndex}#${idx}`,
            sku: pl.sku,
            fixtureCode: fixture.fixtureCode,
            aisleLabel: product.aisleLabel,
            shelfLevel: pl.shelfLevel,
            position: [Number(px.toFixed(4)), Number(py.toFixed(4)), Number(pz.toFixed(4))],
            rotation: [0, -Math.PI / 2, 0],
            scale: [wM, hM, dM],
            normal: [-1, 0, 0],
            picked: false,
          });
        }
      }

      priceTags.push({
        id: `tag-${pl.id}-${pl.sku}`,
        sku: pl.sku,
        productName: product.name,
        brand: product.brand,
        effectivePrice: product.effectivePrice,
        discountPercent: product.discountPercent,
        position: [fixture.posX - fixture.depthM / 2 - 0.02, shelfY - 0.01, slotCenterZ],
        rotationY: -Math.PI / 2,
      });

      if (!skuFocusPoints[pl.sku]) {
        skuFocusPoints[pl.sku] = {
          position: [frontEdgeX, shelfY + hM / 2, slotCenterZ],
          lookFrom: [fixture.posX - 2.6, 1.68, slotCenterZ],
          yaw: -Math.PI / 2,
        };
      }
    }
  }

  return { instances, priceTags, skuFocusPoints };
}
