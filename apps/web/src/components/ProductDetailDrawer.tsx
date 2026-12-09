import React, { useEffect, useState } from "react";
import { MapPin, PackageCheck, ShoppingCart, X } from "lucide-react";
import { ActionButton, GlassPanel, PriceDisplay, QuantityStepper, StatusBadge } from "@immersive-mart/design-system";
import { ProductPreviewCanvas } from "@immersive-mart/three-engine";
import { useStoreApp } from "../store/useStore";

export const ProductDetailDrawer: React.FC = () => {
  const {
    inspectedProduct,
    inspectedInstance,
    closeProductDetail,
    addProductToCart,
    cartItems,
  } = useStoreApp();

  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [inspectedProduct?.sku]);

  if (!inspectedProduct) return null;

  const existingInCart = cartItems.find((i) => i.sku === inspectedProduct.sku)?.quantity ?? 0;
  const remainingAddable = Math.max(0, inspectedProduct.inventoryQuantity - existingInCart);
  const canAdd = inspectedProduct.available && remainingAddable > 0;

  const handleAdd = async () => {
    const ok = await addProductToCart(inspectedProduct, qty, inspectedInstance);
    if (ok) {
      closeProductDetail();
    }
  };

  return (
    <aside
      data-testid="product-detail-drawer"
      aria-label="Product Details"
      className="fixed top-16 right-4 bottom-16 z-30 w-full max-w-md flex flex-col"
    >
      <GlassPanel className="flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">
              {inspectedProduct.brand} · {inspectedProduct.categoryName}
            </div>
            <h2 data-testid="detail-product-name" className="text-lg font-bold text-white leading-snug mt-0.5">
              {inspectedProduct.name}
            </h2>
            <div className="flex items-center gap-2 mt-1 text-xs text-stone-400">
              <span>SKU: {inspectedProduct.sku}</span>
              <span>·</span>
              <span>{inspectedProduct.weightVolume}</span>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-detail-btn"
            onClick={closeProductDetail}
            aria-label="Close product details"
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Interactive 360° 3D Product Inspector */}
          <ProductPreviewCanvas product={inspectedProduct} />

          {/* Packaging Thumbnail + Price + Availability */}
          <div className="flex items-center gap-3.5 p-3 rounded-xl bg-white/5 border border-white/10">
            <img
              src={inspectedProduct.imageUrl}
              alt={inspectedProduct.name}
              className="w-16 h-16 rounded-lg object-cover border border-white/15 shrink-0"
            />
            <div className="flex-1">
              <PriceDisplay
                unitPrice={inspectedProduct.unitPrice}
                effectivePrice={inspectedProduct.effectivePrice}
                discountPercent={inspectedProduct.discountPercent}
                size="lg"
              />
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <StatusBadge
                  label={
                    inspectedProduct.inventoryQuantity > 0
                      ? `${inspectedProduct.inventoryQuantity} available`
                      : "Out of Stock"
                  }
                  tone={
                    inspectedProduct.inventoryQuantity > 5
                      ? "success"
                      : inspectedProduct.inventoryQuantity > 0
                        ? "warning"
                        : "danger"
                  }
                />
                {existingInCart > 0 && (
                  <StatusBadge label={`${existingInCart} in trolley`} tone="neutral" />
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-stone-300">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>Location: <strong>{inspectedProduct.aisleLabel}</strong> (Fixture {inspectedProduct.fixtureCode})</span>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs uppercase tracking-wider text-stone-400 font-semibold">Description</h3>
            <p className="text-sm text-stone-200 leading-relaxed">{inspectedProduct.description}</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs uppercase tracking-wider text-stone-400 font-semibold">Ingredients</h3>
            <p className="text-xs text-stone-300 leading-relaxed bg-black/25 p-3 rounded-xl border border-white/5">
              {inspectedProduct.ingredients}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-stone-400">
            <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Physical Dimensions: {inspectedProduct.dimensionsCm.width} × {inspectedProduct.dimensionsCm.height} × {inspectedProduct.dimensionsCm.depth} cm
            </span>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="p-4 border-t border-white/10 bg-stone-950/60 flex items-center justify-between gap-3">
          <QuantityStepper
            value={qty}
            min={1}
            max={Math.min(99, Math.max(1, remainingAddable))}
            onChange={setQty}
            ariaLabel="Product quantity"
          />
          <ActionButton
            data-testid="detail-add-to-cart-btn"
            disabled={!canAdd}
            onClick={handleAdd}
            className="flex-1"
            size="md"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{canAdd ? `Add ${qty} to Trolley` : "Unavailable"}</span>
          </ActionButton>
        </div>
      </GlassPanel>
    </aside>
  );
};
