import React from "react";
import { ArrowRight, ShoppingBag, Trash2, X } from "lucide-react";
import { formatCurrency } from "@immersive-mart/shared";
import { ActionButton, GlassPanel, QuantityStepper } from "@immersive-mart/design-system";
import { useStoreApp } from "../store/useStore";

export const CartDrawer: React.FC = () => {
  const {
    cartDrawerOpen,
    cartItems,
    totalItems,
    subtotalAmount,
    discountAmount,
    totalAmount,
    setCartDrawerOpen,
    setCheckoutModalOpen,
    updateCartQuantity,
    removeCartItem,
    clearCart,
  } = useStoreApp();

  if (!cartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <aside
        data-testid="cart-drawer"
        aria-label="Shopping Cart"
        className="w-full max-w-md h-full p-3 flex flex-col"
      >
        <GlassPanel className="flex flex-col h-full overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-base font-bold text-white">Your 3D Trolley</h2>
                <p className="text-xs text-stone-400">
                  {totalItems} item{totalItems === 1 ? "" : "s"} synchronized with physical basket
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="close-cart-btn"
              onClick={() => setCartDrawerOpen(false)}
              aria-label="Close shopping cart"
              className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cartItems.length === 0 ? (
              <div data-testid="empty-cart-state" className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
                  <ShoppingBag className="w-7 h-7 text-stone-500" />
                </div>
                <h3 className="text-sm font-semibold text-white">Your trolley is empty</h3>
                <p className="text-xs text-stone-400 mt-1 max-w-xs">
                  Walk through the supermarket aisles and double-click any product to toss it into your 3D trolley.
                </p>
              </div>
            ) : (
              cartItems.map((item) => (
                <div
                  key={item.sku}
                  data-testid={`cart-line-${item.sku}`}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 flex gap-3"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-16 h-16 rounded-lg object-cover border border-white/15 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] text-emerald-300 font-medium">{item.brand}</div>
                        <div className="text-sm font-semibold text-white truncate">{item.name}</div>
                        <div className="text-[11px] text-stone-400">
                          {formatCurrency(item.effectiveUnitPrice)} ea
                          {item.discountPercent > 0 && (
                            <span className="ml-1.5 text-amber-300">(-{item.discountPercent}%)</span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`remove-item-${item.sku}`}
                        onClick={() => removeCartItem(item.sku)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-stone-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <QuantityStepper
                        value={item.quantity}
                        min={1}
                        max={Math.max(1, item.availableStock)}
                        onChange={(next) => updateCartQuantity(item.sku, next)}
                        ariaLabel={`Quantity for ${item.name}`}
                      />
                      <div className="text-right">
                        <div data-testid={`line-total-${item.sku}`} className="text-sm font-bold text-emerald-300 tabular-nums">
                          {formatCurrency(item.lineTotal)}
                        </div>
                        {item.lineDiscount > 0 && (
                          <div className="text-[10px] text-amber-300 tabular-nums">
                            Saved {formatCurrency(item.lineDiscount)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {cartItems.length > 0 && (
            <div className="p-5 border-t border-white/10 bg-stone-950/75 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-stone-300">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(subtotalAmount)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-amber-300">
                    <span>Promotional Savings</span>
                    <span className="tabular-nums">−{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-white pt-1.5 border-t border-white/10">
                  <span>Estimated Total</span>
                  <span data-testid="cart-drawer-total" className="text-emerald-300 tabular-nums">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <ActionButton variant="ghost" size="sm" onClick={clearCart}>
                  Clear
                </ActionButton>
                <ActionButton
                  data-testid="proceed-checkout-btn"
                  className="flex-1"
                  onClick={() => setCheckoutModalOpen(true)}
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </ActionButton>
              </div>
            </div>
          )}
        </GlassPanel>
      </aside>
    </div>
  );
};
