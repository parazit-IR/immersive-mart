import React from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Crosshair,
  HelpCircle,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  formatCurrency,
  STORE_WAYPOINTS,
  type GraphicsPreset,
} from "@immersive-mart/shared";
import { ActionButton, GlassPanel, PriceDisplay, StatusBadge } from "@immersive-mart/design-system";
import { useStoreApp } from "../store/useStore";

export interface StoreHudProps {
  onResetPosition: () => void;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
}

const PRESETS: Array<{ value: GraphicsPreset; label: string }> = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Med" },
  { value: "high", label: "High" },
  { value: "ultra", label: "Ultra" },
];

export const StoreHud: React.FC<StoreHudProps> = ({
  onResetPosition,
  showTouchControls,
  onToggleTouchControls,
}) => {
  const {
    totalItems,
    totalAmount,
    discountAmount,
    hoveredProduct,
    pointerLockEnabled,
    qualityPreset,
    backendConnected,
    toasts,
    helpModalOpen,
    locatedSku,
    setQualityPreset,
    setPointerLockEnabled,
    setCartDrawerOpen,
    setSearchDrawerOpen,
    setHelpModalOpen,
    setLocatedSku,
    teleportTo,
    dismissToast,
  } = useStoreApp();

  return (
    <>
      {/* === TOP ARCHITECTURAL NAVIGATION BAR === */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-3 md:p-4 flex flex-wrap items-center justify-between gap-2">
        {/* Brand Identity + Search Trigger */}
        <div className="pointer-events-auto flex items-center gap-2">
          <GlassPanel className="px-3.5 py-2 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-inner">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-wide text-white font-display">
                VERDANT MARKET
              </div>
              <div className="text-[10px] uppercase tracking-widest text-emerald-300/90 flex items-center gap-1.5">
                <span>ImmersiveMart 3D</span>
                <span
                  className={`inline-block w-1.5 h-1.5 rounded-full ${backendConnected ? "bg-emerald-400" : "bg-amber-400"}`}
                  title={backendConnected ? "Live PostgreSQL Backend Connected" : "Local Preview Mode"}
                />
              </div>
            </div>
          </GlassPanel>

          <button
            type="button"
            data-testid="open-search-btn"
            onClick={() => setSearchDrawerOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-stone-950/82 hover:bg-stone-900/90 text-stone-200 border border-white/15 backdrop-blur-md shadow-xl text-sm transition cursor-pointer"
          >
            <Search className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Search 36 Products</span>
            <kbd className="hidden md:inline-block text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-stone-300">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right Controls: Quality Preset, Immersion Toggle, Reset, Help, Admin, Cart Pill */}
        <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
          <GlassPanel className="hidden lg:flex items-center gap-1 px-2 py-1.5" aria-label="Graphics Quality Preset">
            <SlidersHorizontal className="w-3.5 h-3.5 text-stone-400 ml-1 mr-1" />
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                data-testid={`quality-${p.value}`}
                onClick={() => setQualityPreset(p.value)}
                className={`px-2 py-1 text-xs rounded-lg font-medium transition cursor-pointer ${
                  qualityPreset === p.value
                    ? "bg-emerald-600 text-white shadow"
                    : "text-stone-300 hover:bg-white/10"
                }`}
              >
                {p.label}
              </button>
            ))}
          </GlassPanel>

          <GlassPanel className="flex items-center gap-1 p-1">
            <button
              type="button"
              onClick={() => setPointerLockEnabled(!pointerLockEnabled)}
              title="Toggle First-Person Pointer Lock (Esc to exit)"
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                pointerLockEnabled ? "bg-emerald-600 text-white" : "text-stone-200 hover:bg-white/10"
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{pointerLockEnabled ? "Locked (Esc)" : "FP Look"}</span>
            </button>
            <button
              type="button"
              data-testid="reset-position-btn"
              onClick={onResetPosition}
              title="Reset to Store Entrance"
              className="p-1.5 rounded-xl text-stone-200 hover:bg-white/10 transition cursor-pointer"
              aria-label="Reset position"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTouchControls}
              title="Toggle Touch / On-Screen Controls"
              className={`p-1.5 rounded-xl transition cursor-pointer ${
                showTouchControls ? "bg-emerald-600 text-white" : "text-stone-200 hover:bg-white/10"
              }`}
              aria-label="Toggle touch controls"
            >
              <Settings2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHelpModalOpen(!helpModalOpen)}
              title="Navigation & Shopping Controls"
              className="p-1.5 rounded-xl text-stone-200 hover:bg-white/10 transition cursor-pointer"
              aria-label="Controls help"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <Link
              to="/admin"
              data-testid="admin-nav-link"
              title="Store Administration Portal"
              className="p-1.5 rounded-xl text-stone-200 hover:bg-white/10 transition"
              aria-label="Administration portal"
            >
              <ShieldCheck className="w-4 h-4" />
            </Link>
          </GlassPanel>

          {/* Live Cart Pill */}
          <button
            type="button"
            data-testid="open-cart-btn"
            onClick={() => setCartDrawerOpen(true)}
            className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40 shadow-xl shadow-emerald-950/50 transition cursor-pointer"
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5" />
              <span
                data-testid="cart-badge-count"
                className="absolute -top-2 -right-2.5 min-w-[1.2rem] h-5 px-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-extrabold flex items-center justify-center tabular-nums"
              >
                {totalItems}
              </span>
            </div>
            <div className="text-left leading-tight">
              <div data-testid="cart-hud-total" className="text-sm font-bold tabular-nums">
                {formatCurrency(totalAmount)}
              </div>
              <div className="text-[10px] text-emerald-100/90">
                {discountAmount > 0 ? `Saved ${formatCurrency(discountAmount)}` : "View Trolley"}
              </div>
            </div>
          </button>
        </div>
      </header>

      {/* === AISLE QUICK-JUMP ACCESSIBLE DIRECTORY BAR (BOTTOM CENTER) === */}
      <nav
        aria-label="Store Aisle Quick Navigation"
        className="pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96vw]"
      >
        <div className="pointer-events-auto px-2.5 py-1.5 rounded-2xl bg-stone-950/92 border border-white/20 shadow-2xl backdrop-blur-md flex items-center gap-1 overflow-x-auto">
          <Compass className="w-4 h-4 text-emerald-400 shrink-0 mx-1" />
          {STORE_WAYPOINTS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              data-testid={`waypoint-${wp.id}`}
              onClick={() => teleportTo(wp.position, wp.yaw, wp.pitch)}
              className="shrink-0 px-2.5 py-1 text-xs font-medium text-stone-100 hover:text-white hover:bg-emerald-600/35 rounded-lg transition cursor-pointer whitespace-nowrap"
            >
              {wp.label}
            </button>
          ))}
        </div>
      </nav>

      {/* === ACTIVE WAYPOINT LOCATOR BANNER === */}
      {locatedSku && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20">
          <GlassPanel tone="emerald" className="px-4 py-2 flex items-center gap-3 text-xs">
            <span>Guiding to shelf beacon for <strong>{locatedSku}</strong></span>
            <button
              type="button"
              onClick={() => setLocatedSku(null)}
              className="underline text-emerald-200 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </GlassPanel>
        </div>
      )}

      {/* === PER-INSTANCE PRODUCT HOVER TOOLTIP === */}
      {hoveredProduct && (
        <div
          data-testid="hover-product-tooltip"
          className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-20"
        >
          <GlassPanel className="px-4 py-2.5 flex items-center gap-4 min-w-[280px]">
            <img
              src={hoveredProduct.imageUrl}
              alt={hoveredProduct.name}
              className="w-11 h-11 rounded-lg object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold">
                {hoveredProduct.brand} · {hoveredProduct.aisleLabel}
              </div>
              <div className="text-sm font-bold text-white truncate">{hoveredProduct.name}</div>
              <div className="flex items-center justify-between gap-3 mt-0.5">
                <PriceDisplay
                  unitPrice={hoveredProduct.unitPrice}
                  effectivePrice={hoveredProduct.effectivePrice}
                  discountPercent={hoveredProduct.discountPercent}
                  size="sm"
                />
                <StatusBadge
                  label={
                    hoveredProduct.inventoryQuantity > 0
                      ? `${hoveredProduct.inventoryQuantity} in stock`
                      : "Out of stock"
                  }
                  tone={hoveredProduct.inventoryQuantity > 5 ? "success" : hoveredProduct.inventoryQuantity > 0 ? "warning" : "danger"}
                />
              </div>
              <div className="text-[11px] text-stone-400 mt-1">
                Click to inspect 3D · Double-click to place in trolley
              </div>
            </div>
          </GlassPanel>
        </div>
      )}

      {/* === CENTER RETICLE IN POINTER-LOCK MODE === */}
      {pointerLockEnabled && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="w-2.5 h-2.5 rounded-full border-2 border-emerald-300/90 bg-white/30 shadow" />
        </div>
      )}

      {/* === CONTROLS HELP MODAL === */}
      {helpModalOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <GlassPanel className="max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Navigating Verdant Market</h2>
              <button
                type="button"
                onClick={() => setHelpModalOpen(false)}
                className="text-stone-400 hover:text-white text-sm cursor-pointer"
              >
                Close
              </button>
            </div>
            <ul className="space-y-2 text-sm text-stone-300">
              <li><strong className="text-white">Move:</strong> W / A / S / D or Arrow Keys (hold Shift for brisk walk)</li>
              <li><strong className="text-white">Look Around:</strong> Drag with mouse, Q / E keys, or click <em>FP Look</em> (Esc releases)</li>
              <li><strong className="text-white">Inspect Product:</strong> Single-click any item on a shelf or cooler</li>
              <li><strong className="text-white">Put in Trolley:</strong> Double-click any item to fly 1 unit into your physical 3D cart</li>
              <li><strong className="text-white">Search &amp; Locate:</strong> Press Ctrl+K or click Search to find items &amp; highlight their shelf</li>
            </ul>
            <div className="pt-2 flex justify-end">
              <ActionButton onClick={() => setHelpModalOpen(false)}>Got it</ActionButton>
            </div>
          </GlassPanel>
        </div>
      )}

      {/* === TOAST NOTIFICATIONS === */}
      <div className="pointer-events-none fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            data-testid="store-toast"
            onClick={() => dismissToast(t.id)}
            className={`pointer-events-auto px-4 py-2.5 rounded-xl text-sm font-medium border shadow-xl backdrop-blur-md cursor-pointer ${
              t.tone === "error"
                ? "bg-rose-950/90 text-rose-100 border-rose-500/40"
                : t.tone === "info"
                  ? "bg-sky-950/90 text-sky-100 border-sky-500/40"
                  : "bg-emerald-950/92 text-emerald-50 border-emerald-500/40"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
};
