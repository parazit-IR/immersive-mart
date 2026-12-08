import React, { useMemo, useState } from "react";
import { MapPin, Search, ShoppingCart, X } from "lucide-react";
import type { Product } from "@immersive-mart/shared";
import { ActionButton, GlassPanel, PriceDisplay, StatusBadge } from "@immersive-mart/design-system";
import { useStoreApp } from "../store/useStore";

export interface CatalogSearchDrawerProps {
  onLocateProduct: (product: Product) => void;
}

export const CatalogSearchDrawer: React.FC<CatalogSearchDrawerProps> = ({ onLocateProduct }) => {
  const {
    searchDrawerOpen,
    categories,
    products,
    setSearchDrawerOpen,
    openProductDetail,
    addProductToCart,
  } = useStoreApp();

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [maxPrice, setMaxPrice] = useState<number>(20);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [discountedOnly, setDiscountedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "discount" | "name">("featured");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) return false;
      if (p.effectivePrice > maxPrice) return false;
      if (inStockOnly && (!p.available || p.inventoryQuantity <= 0)) return false;
      if (discountedOnly && p.discountPercent <= 0) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.sku} ${p.categoryName} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price-asc") sorted.sort((a, b) => a.effectivePrice - b.effectivePrice);
    else if (sortBy === "price-desc") sorted.sort((a, b) => b.effectivePrice - a.effectivePrice);
    else if (sortBy === "discount") sorted.sort((a, b) => b.discountPercent - a.discountPercent);
    else if (sortBy === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [products, query, selectedCategory, maxPrice, inStockOnly, discountedOnly, sortBy]);

  if (!searchDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-30 flex justify-start bg-black/45 backdrop-blur-[2px]">
      <aside
        data-testid="catalog-search-drawer"
        aria-label="Store Product Catalog Search"
        className="w-full max-w-xl h-full p-3 flex flex-col"
      >
        <GlassPanel className="flex flex-col h-full overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">Store Catalog &amp; Aisle Finder</h2>
              <p className="text-xs text-stone-400">
                Showing {filtered.length} of {products.length} unique purchasable SKUs
              </p>
            </div>
            <button
              type="button"
              data-testid="close-search-btn"
              onClick={() => setSearchDrawerOpen(false)}
              aria-label="Close catalog search"
              className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search & Filter Controls */}
          <div className="p-4 border-b border-white/10 space-y-3 bg-stone-950/40">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                data-testid="catalog-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search milk, pasta, olive oil, chocolate, SKU..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-900/90 border border-white/15 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                data-testid="cat-filter-all"
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                  selectedCategory === "all" ? "bg-emerald-600 text-white" : "bg-white/10 text-stone-300 hover:bg-white/15"
                }`}
              >
                All ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  data-testid={`cat-filter-${cat.slug}`}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                    selectedCategory === cat.slug ? "bg-emerald-600 text-white" : "bg-white/10 text-stone-300 hover:bg-white/15"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Price, Availability & Sort Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-300">
              <label className="flex items-center gap-2">
                <span>Max: <strong className="text-emerald-300">${maxPrice}</strong></span>
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={1}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-24 accent-emerald-500"
                />
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>In stock</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={discountedOnly}
                  onChange={(e) => setDiscountedOnly(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>On sale</span>
              </label>

              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-2.5 py-1 rounded-lg bg-stone-900 border border-white/15 text-xs text-white"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="discount">Biggest Savings</option>
                <option value="name">Name: A–Z</option>
              </select>
            </div>
          </div>

          {/* Filtered Product Cards */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {filtered.map((product) => (
              <div
                key={product.sku}
                data-testid={`catalog-card-${product.sku}`}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center gap-3 transition"
              >
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-14 h-14 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-emerald-300 font-medium">
                    {product.brand} · {product.aisleLabel}
                  </div>
                  <div className="text-sm font-semibold text-white truncate">{product.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <PriceDisplay
                      unitPrice={product.unitPrice}
                      effectivePrice={product.effectivePrice}
                      discountPercent={product.discountPercent}
                      size="sm"
                    />
                    <StatusBadge
                      label={product.inventoryQuantity > 0 ? `${product.inventoryQuantity} left` : "Out"}
                      tone={product.inventoryQuantity > 5 ? "success" : product.inventoryQuantity > 0 ? "warning" : "danger"}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <ActionButton
                    size="sm"
                    variant="secondary"
                    data-testid={`locate-btn-${product.sku}`}
                    onClick={() => {
                      onLocateProduct(product);
                      setSearchDrawerOpen(false);
                    }}
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Locate</span>
                  </ActionButton>
                  <div className="flex gap-1">
                    <ActionButton
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSearchDrawerOpen(false);
                        openProductDetail(product);
                      }}
                    >
                      Inspect
                    </ActionButton>
                    <ActionButton
                      size="sm"
                      disabled={!product.available || product.inventoryQuantity <= 0}
                      onClick={() => addProductToCart(product, 1)}
                      aria-label={`Add ${product.name} to cart`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </ActionButton>
                  </div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-12 text-stone-400 text-sm">
                No products match your current filters.
              </div>
            )}
          </div>
        </GlassPanel>
      </aside>
    </div>
  );
};
