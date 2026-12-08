import { describe, expect, it } from "vitest";
import {
  calculateCartSummary,
  calculateLinePricing,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_SHELF_PLACEMENTS,
  STORE_FIXTURES,
} from "./index";

describe("shared pricing & catalog integrity", () => {
  it("computes integer-cent line pricing and discounts accurately without float drift", () => {
    const line = calculateLinePricing(14.99, 15, 2);
    expect(line.unitPriceCents).toBe(1499);
    expect(line.effectiveUnitPriceCents).toBe(1274);
    expect(line.lineSubtotalCents).toBe(2998);
    expect(line.lineTotalCents).toBe(2548);
    expect(line.lineDiscountCents).toBe(450);
  });

  it("applies free standard shipping at or above $50 and charges express/standard properly", () => {
    const under50 = calculateCartSummary(
      [{ unitPrice: 10, discountPercent: 0, quantity: 3 }],
      "STANDARD"
    );
    expect(under50.deliveryFee).toBe(4.99);
    expect(under50.totalAmount).toBe(34.99);

    const over50 = calculateCartSummary(
      [{ unitPrice: 25, discountPercent: 0, quantity: 2 }],
      "STANDARD"
    );
    expect(over50.deliveryFee).toBe(0);
    expect(over50.totalAmount).toBe(50);

    const pickup = calculateCartSummary(
      [{ unitPrice: 12.5, discountPercent: 0, quantity: 1 }],
      "PICKUP"
    );
    expect(pickup.deliveryFee).toBe(0);
    expect(pickup.totalAmount).toBe(12.5);
  });

  it("contains at least 30 distinct purchasable SKUs mapped cleanly to valid fixtures", () => {
    expect(SEED_PRODUCTS.length).toBeGreaterThanOrEqual(36);
    expect(SEED_CATEGORIES.length).toBe(6);
    const skus = new Set(SEED_PRODUCTS.map((p) => p.sku));
    expect(skus.size).toBe(SEED_PRODUCTS.length);

    const fixtureCodes = new Set(STORE_FIXTURES.map((f) => f.fixtureCode));
    for (const p of SEED_SHELF_PLACEMENTS) {
      expect(fixtureCodes.has(p.fixtureCode)).toBe(true);
      expect(skus.has(p.sku)).toBe(true);
    }
  });
});
