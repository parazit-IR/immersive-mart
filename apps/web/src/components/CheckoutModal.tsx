import React, { useState } from "react";
import { CheckCircle2, CreditCard, Lock, Truck, X } from "lucide-react";
import {
  calculateCartSummary,
  formatCurrency,
  type DeliveryMethod,
} from "@immersive-mart/shared";
import { ActionButton, GlassPanel } from "@immersive-mart/design-system";
import { useStoreApp } from "../store/useStore";

export const CheckoutModal: React.FC = () => {
  const {
    checkoutModalOpen,
    lastOrderConfirmation,
    cartItems,
    setCheckoutModalOpen,
    clearOrderConfirmation,
    submitCheckout,
  } = useStoreApp();

  const [customerName, setCustomerName] = useState("Elena Vance");
  const [customerEmail, setCustomerEmail] = useState("elena.vance@example.com");
  const [customerPhone, setCustomerPhone] = useState("+1-555-0194");
  const [shippingStreet, setShippingStreet] = useState("742 Evergreen Terrace");
  const [shippingCity, setShippingCity] = useState("Portland");
  const [shippingPostalCode, setShippingPostalCode] = useState("97205");
  const [shippingCountry, setShippingCountry] = useState("United States");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("STANDARD");
  const [paymentMethod, setPaymentMethod] = useState<"CARD" | "DIGITAL_WALLET">("CARD");
  const [cardHolderName, setCardHolderName] = useState("Elena Vance");
  const [cardLastFour, setCardLastFour] = useState("4242");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!checkoutModalOpen && !lastOrderConfirmation) return null;

  const summary = calculateCartSummary(
    cartItems.map((i) => ({
      unitPrice: i.unitPrice,
      discountPercent: i.discountPercent,
      quantity: i.quantity,
    })),
    deliveryMethod
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!customerName.trim() || !customerEmail.includes("@") || !shippingStreet.trim() || !shippingCity.trim()) {
      setErrorMsg("Please fill out all required customer and delivery address fields.");
      return;
    }
    setSubmitting(true);
    try {
      await submitCheckout({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        shippingStreet: shippingStreet.trim(),
        shippingCity: shippingCity.trim(),
        shippingPostalCode: shippingPostalCode.trim(),
        shippingCountry: shippingCountry.trim(),
        deliveryMethod,
        paymentMethod,
        cardHolderName: cardHolderName.trim() || customerName.trim(),
        cardLastFour: cardLastFour.replace(/\D/g, "").slice(-4).padStart(4, "0"),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Checkout failed. Please review your details.");
    } finally {
      setSubmitting(false);
    }
  };

  // === ORDER CONFIRMATION VIEW ===
  if (lastOrderConfirmation) {
    return (
      <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
        <GlassPanel
          data-testid="order-confirmation-modal"
          className="max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Order Confirmed</h2>
                <p className="text-xs text-stone-400">
                  Reference:{" "}
                  <strong data-testid="order-reference-code" className="text-emerald-300 font-mono">
                    {lastOrderConfirmation.orderReference}
                  </strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearOrderConfirmation}
              aria-label="Close order confirmation"
              className="p-1.5 text-stone-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1.5 text-stone-300">
            <div><strong className="text-white">Customer:</strong> {lastOrderConfirmation.customerName} ({lastOrderConfirmation.customerEmail})</div>
            <div><strong className="text-white">Delivery:</strong> {lastOrderConfirmation.deliveryMethod} · {lastOrderConfirmation.shippingAddress}</div>
            <div><strong className="text-white">Payment:</strong> {lastOrderConfirmation.paymentStatus} ({lastOrderConfirmation.paymentProvider} · {lastOrderConfirmation.paymentReference})</div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs uppercase tracking-wider text-stone-400 font-semibold">Items Purchased</h3>
            <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-black/25">
              {lastOrderConfirmation.items.map((it) => (
                <div key={it.sku} className="px-3.5 py-2.5 flex justify-between text-sm">
                  <span className="text-stone-200">
                    {it.quantity} × {it.productName}
                  </span>
                  <span className="text-emerald-300 font-semibold tabular-nums">
                    {formatCurrency(it.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1 text-sm border-t border-white/10 pt-3">
            <div className="flex justify-between text-stone-300">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatCurrency(lastOrderConfirmation.subtotalAmount)}</span>
            </div>
            {lastOrderConfirmation.discountAmount > 0 && (
              <div className="flex justify-between text-amber-300">
                <span>Discounts</span>
                <span className="tabular-nums">−{formatCurrency(lastOrderConfirmation.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-300">
              <span>Delivery Fee</span>
              <span className="tabular-nums">{formatCurrency(lastOrderConfirmation.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-white pt-1.5">
              <span>Total Paid (Simulated)</span>
              <span data-testid="order-total-paid" className="text-emerald-300 tabular-nums">
                {formatCurrency(lastOrderConfirmation.totalAmount)}
              </span>
            </div>
          </div>

          <ActionButton
            data-testid="continue-shopping-btn"
            className="w-full"
            onClick={clearOrderConfirmation}
          >
            Return to Supermarket
          </ActionButton>
        </GlassPanel>
      </div>
    );
  }

  // === CHECKOUT FORM ===
  return (
    <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <GlassPanel
        data-testid="checkout-modal"
        className="max-w-2xl w-full p-6 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="text-xl font-bold text-white">Express Checkout</h2>
            <p className="text-xs text-stone-400">
              Server-validated pricing, live inventory reservation &amp; simulated payment
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutModalOpen(false)}
            aria-label="Close checkout"
            className="p-1.5 text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-4">
            <div className="space-y-2.5">
              <h3 className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">
                1. Customer &amp; Delivery Address
              </h3>
              <input
                required
                data-testid="checkout-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="email"
                  data-testid="checkout-email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
                />
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
                />
              </div>
              <input
                required
                data-testid="checkout-street"
                value={shippingStreet}
                onChange={(e) => setShippingStreet(e.target.value)}
                placeholder="Street Address"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
                />
                <input
                  required
                  value={shippingPostalCode}
                  onChange={(e) => setShippingPostalCode(e.target.value)}
                  placeholder="Postal Code"
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
                />
              </div>
              <input
                required
                value={shippingCountry}
                onChange={(e) => setShippingCountry(e.target.value)}
                placeholder="Country"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-xs uppercase tracking-wider text-emerald-300 font-semibold flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" /> 2. Delivery Method
              </h3>
              {(
                [
                  ["STANDARD", "Standard Same-Day", "Free over $50 ($4.99 under)"],
                  ["EXPRESS", "Express 1-Hour Courier", "$9.99"],
                  ["PICKUP", "Curbside Store Pickup", "Free"],
                ] as const
              ).map(([code, label, price]) => (
                <label
                  key={code}
                  className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer text-xs ${
                    deliveryMethod === code
                      ? "bg-emerald-500/15 border-emerald-400/50 text-white"
                      : "bg-white/5 border-white/10 text-stone-300"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      checked={deliveryMethod === code}
                      onChange={() => setDeliveryMethod(code)}
                      className="accent-emerald-500"
                    />
                    <span className="font-medium">{label}</span>
                  </span>
                  <span className="text-emerald-300">{price}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-xs uppercase tracking-wider text-emerald-300 font-semibold flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" /> 3. Simulated Payment
              </h3>
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-[11px] text-amber-200 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Simulated Payment Gateway — no real charges or external merchant credentials required.</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    paymentMethod === "CARD"
                      ? "bg-emerald-600/30 border-emerald-400 text-white"
                      : "bg-white/5 border-white/10 text-stone-300"
                  }`}
                >
                  Simulated Card
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("DIGITAL_WALLET")}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    paymentMethod === "DIGITAL_WALLET"
                      ? "bg-emerald-600/30 border-emerald-400 text-white"
                      : "bg-white/5 border-white/10 text-stone-300"
                  }`}
                >
                  Digital Wallet
                </button>
              </div>
              <input
                value={cardHolderName}
                onChange={(e) => setCardHolderName(e.target.value)}
                placeholder="Name on Card"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
              />
              <input
                value={cardLastFour}
                onChange={(e) => setCardLastFour(e.target.value)}
                maxLength={4}
                placeholder="Simulated Last 4 Digits (e.g. 4242)"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-sm text-white font-mono"
              />

              {/* Order Summary */}
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-xs">
                <div className="font-semibold text-white mb-1">
                  Order Summary ({summary.totalItems} items)
                </div>
                <div className="flex justify-between text-stone-300">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(summary.subtotalAmount)}</span>
                </div>
                {summary.discountAmount > 0 && (
                  <div className="flex justify-between text-amber-300">
                    <span>Discounts</span>
                    <span className="tabular-nums">−{formatCurrency(summary.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-300">
                  <span>Delivery</span>
                  <span className="tabular-nums">{formatCurrency(summary.deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white pt-1.5 border-t border-white/10">
                  <span>Total</span>
                  <span className="text-emerald-300 tabular-nums">{formatCurrency(summary.totalAmount)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/40 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}
              <ActionButton
                type="submit"
                data-testid="confirm-purchase-btn"
                disabled={submitting || cartItems.length === 0}
                className="w-full"
                size="lg"
              >
                {submitting ? "Validating & Processing..." : `Complete Order · ${formatCurrency(summary.totalAmount)}`}
              </ActionButton>
            </div>
          </div>
        </form>
      </GlassPanel>
    </div>
  );
};
