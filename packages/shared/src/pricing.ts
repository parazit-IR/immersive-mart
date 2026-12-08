import type { DeliveryMethod } from "./types";

export const FREE_STANDARD_THRESHOLD_CENTS = 5000;

export const DELIVERY_FEES_CENTS: Record<DeliveryMethod, number> = {
  STANDARD: 499,
  EXPRESS: 999,
  PICKUP: 0,
};

export function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function computeEffectiveUnitPriceCents(unitPrice: number, discountPercent: number): number {
  const baseCents = Math.max(0, toCents(unitPrice));
  const clampedDiscount = Math.min(100, Math.max(0, discountPercent));
  const discountCents = Math.round((baseCents * clampedDiscount) / 100);
  return Math.max(0, baseCents - discountCents);
}

export interface LinePricingResult {
  unitPriceCents: number;
  effectiveUnitPriceCents: number;
  lineSubtotalCents: number;
  lineDiscountCents: number;
  lineTotalCents: number;
}

export function calculateLinePricing(
  unitPrice: number,
  discountPercent: number,
  quantity: number
): LinePricingResult {
  const qty = Math.max(0, Math.floor(quantity));
  const unitPriceCents = Math.max(0, toCents(unitPrice));
  const effectiveUnitPriceCents = computeEffectiveUnitPriceCents(unitPrice, discountPercent);
  const lineSubtotalCents = unitPriceCents * qty;
  const lineTotalCents = effectiveUnitPriceCents * qty;
  const lineDiscountCents = Math.max(0, lineSubtotalCents - lineTotalCents);
  return {
    unitPriceCents,
    effectiveUnitPriceCents,
    lineSubtotalCents,
    lineDiscountCents,
    lineTotalCents,
  };
}

export interface CartPricingSummary {
  totalItems: number;
  subtotalAmount: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
}

export function calculateDeliveryFeeCents(
  netSubtotalCents: number,
  deliveryMethod: DeliveryMethod
): number {
  if (deliveryMethod === "PICKUP") return 0;
  if (deliveryMethod === "STANDARD" && netSubtotalCents >= FREE_STANDARD_THRESHOLD_CENTS) {
    return 0;
  }
  return DELIVERY_FEES_CENTS[deliveryMethod];
}

export function calculateCartSummary(
  lines: Array<{ unitPrice: number; discountPercent: number; quantity: number }>,
  deliveryMethod?: DeliveryMethod
): CartPricingSummary {
  let totalItems = 0;
  let subtotalCents = 0;
  let discountCents = 0;
  let netCents = 0;

  for (const line of lines) {
    const qty = Math.max(0, Math.floor(line.quantity));
    if (qty === 0) continue;
    const lp = calculateLinePricing(line.unitPrice, line.discountPercent, qty);
    totalItems += qty;
    subtotalCents += lp.lineSubtotalCents;
    discountCents += lp.lineDiscountCents;
    netCents += lp.lineTotalCents;
  }

  const deliveryFeeCents =
    deliveryMethod && totalItems > 0 ? calculateDeliveryFeeCents(netCents, deliveryMethod) : 0;

  return {
    totalItems,
    subtotalAmount: fromCents(subtotalCents),
    discountAmount: fromCents(discountCents),
    deliveryFee: fromCents(deliveryFeeCents),
    totalAmount: fromCents(netCents + deliveryFeeCents),
  };
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
