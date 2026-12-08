import { describe, expect, it } from "vitest";
import { SEED_PRODUCTS } from "@immersive-mart/shared";
import {
  BASKET_INTERIOR,
  MAX_VISIBLE_TROLLEY_ITEMS,
  packCartItemsDeterministically,
} from "./cartPacker";

describe("packCartItemsDeterministically", () => {
  it("packs varied groceries inside the trolley basket with zero AABB overlap", () => {
    const sample = SEED_PRODUCTS.slice(0, 12).map((p, idx) => ({
      sku: p.sku,
      archetype: p.archetype,
      packageColorHex: p.packageColorHex,
      accentColorHex: p.accentColorHex,
      textureUrl: p.textureUrl,
      dimensionsCm: p.dimensionsCm,
      quantity: idx < 4 ? 2 : 1,
    }));

    const result = packCartItemsDeterministically(sample);
    expect(result.totalLogicalUnits).toBe(16);
    expect(result.visibleSlots.length).toBeGreaterThan(0);

    // Every packed unit must stay strictly within basket interior X/Z bounds
    for (const slot of result.visibleSlots) {
      const [x, y, z] = slot.position;
      const [w, h, d] = slot.sizeMeters;
      expect(x - w / 2).toBeGreaterThanOrEqual(-BASKET_INTERIOR.width / 2 - 0.002);
      expect(x + w / 2).toBeLessThanOrEqual(BASKET_INTERIOR.width / 2 + 0.002);
      expect(z - d / 2).toBeGreaterThanOrEqual(-BASKET_INTERIOR.length / 2 - 0.002);
      expect(z + d / 2).toBeLessThanOrEqual(BASKET_INTERIOR.length / 2 + 0.002);
      expect(y - h / 2).toBeGreaterThanOrEqual(-0.001);
    }

    // Verify pairwise zero AABB overlap
    for (let i = 0; i < result.visibleSlots.length; i++) {
      for (let j = i + 1; j < result.visibleSlots.length; j++) {
        const a = result.visibleSlots[i];
        const b = result.visibleSlots[j];
        const overlapX = Math.abs(a.position[0] - b.position[0]) < (a.sizeMeters[0] + b.sizeMeters[0]) / 2 - 0.001;
        const overlapY = Math.abs(a.position[1] - b.position[1]) < (a.sizeMeters[1] + b.sizeMeters[1]) / 2 - 0.001;
        const overlapZ = Math.abs(a.position[2] - b.position[2]) < (a.sizeMeters[2] + b.sizeMeters[2]) / 2 - 0.001;
        expect(overlapX && overlapY && overlapZ, `Overlap between ${a.slotKey} and ${b.slotKey}`).toBe(false);
      }
    }
  });

  it("handles cart overflow gracefully when logical quantity exceeds physical capacity", () => {
    const p = SEED_PRODUCTS[13]; // sleek beverage can
    const res = packCartItemsDeterministically([
      {
        sku: p.sku,
        archetype: p.archetype,
        packageColorHex: p.packageColorHex,
        accentColorHex: p.accentColorHex,
        textureUrl: p.textureUrl,
        dimensionsCm: p.dimensionsCm,
        quantity: 48,
      },
    ]);
    expect(res.totalLogicalUnits).toBe(48);
    expect(res.visibleSlots.length).toBeLessThanOrEqual(MAX_VISIBLE_TROLLEY_ITEMS);
    expect(res.overflowCount).toBe(48 - res.visibleSlots.length);
  });
});
