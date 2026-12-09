import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GraphicsPreset, Product, ShelfInstance } from "@immersive-mart/shared";
import {
  ClickDisambiguator,
  SupermarketScene,
  type TelemetrySnapshot,
  type TouchNavigationState,
} from "@immersive-mart/three-engine";
import { useStoreApp } from "../store/useStore";
import { StoreHud } from "../components/StoreHud";
import { ProductDetailDrawer } from "../components/ProductDetailDrawer";
import { CartDrawer } from "../components/CartDrawer";
import { CatalogSearchDrawer } from "../components/CatalogSearchDrawer";
import { CheckoutModal } from "../components/CheckoutModal";
import { MobileTouchControls } from "../components/MobileTouchControls";

interface DebugBridge {
  teleport: (pos: [number, number, number], yaw: number, pitch?: number) => void;
  getPosition: () => { pos: [number, number, number]; yaw: number; pitch: number };
  getTelemetry: () => TelemetrySnapshot;
  getCartSummary: () => { totalItems: number; totalAmount: number; skus: string[] };
  getProductsCount: () => number;
  getInstancesCount: () => number;
  getActiveTransfersCount: () => number;
  setQuality: (preset: GraphicsPreset) => void;
  hoverSku: (sku: string | null) => boolean;
  singleClickSku: (sku: string) => boolean;
  doubleClickSku: (sku: string) => Promise<boolean>;
  locateSku: (sku: string | null) => void;
}

declare global {
  interface Window {
    __IMMERSIVEMART_DEBUG__?: DebugBridge;
  }
}

export const StorefrontPage: React.FC = () => {
  const {
    fixtures,
    placements,
    products,
    cartItems,
    pickedInstanceIds,
    hoveredInstance,
    inspectedProduct,
    locatedSku,
    activeTransfers,
    quality,
    pointerLockEnabled,
    cartDrawerOpen,
    searchDrawerOpen,
    checkoutModalOpen,
    lastOrderConfirmation,
    helpModalOpen,
    teleportTarget,
    bootstrap,
    setPointerLockEnabled,
    setHovered,
    openProductDetail,
    setLocatedSku,
    setCartDrawerOpen,
    setSearchDrawerOpen,
    setQualityPreset,
    teleportTo,
    addProductToCart,
    completeTransfer,
  } = useStoreApp();

  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches
  );

  const touchStateRef = useRef<TouchNavigationState>({
    moveX: 0,
    moveZ: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  const telemetryRef = useRef<TelemetrySnapshot>({
    fps: 60,
    frameTimeMs: 16.6,
    drawCalls: 0,
    triangles: 0,
    textures: 0,
    geometries: 0,
    cameraPosition: [0, 1.68, 12.6],
    totalShelfInstances: 0,
  });

  const positionRef = useRef<{ pos: [number, number, number]; yaw: number; pitch: number }>({
    pos: [0, 1.68, 12.6],
    yaw: 0,
    pitch: -0.04,
  });

  const layoutInfoRef = useRef<{
    instances: ShelfInstance[];
    skuFocusPoints: Record<string, { position: [number, number, number]; lookFrom: [number, number, number]; yaw: number }>;
  }>({
    instances: [],
    skuFocusPoints: {},
  });

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // Ctrl+K / Cmd+K opens Catalog Search; Escape closes active overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchDrawerOpen(!useStoreApp.getState().searchDrawerOpen);
      } else if (e.key === "Escape") {
        const s = useStoreApp.getState();
        if (s.inspectedProduct) s.closeProductDetail();
        else if (s.cartDrawerOpen) s.setCartDrawerOpen(false);
        else if (s.searchDrawerOpen) s.setSearchDrawerOpen(false);
        else if (s.checkoutModalOpen) s.setCheckoutModalOpen(false);
        else if (s.helpModalOpen) s.setHelpModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setSearchDrawerOpen]);

  // Deterministic 220ms Single-Click vs Double-Click disambiguator
  const disambiguator = useMemo(
    () =>
      new ClickDisambiguator<{ instance: ShelfInstance; product: Product }>({
        windowMs: 220,
        getKey: (p) => p.instance.instanceId,
        onSingleClick: ({ instance, product }) => {
          openProductDetail(product, instance);
        },
        onDoubleClick: ({ instance, product }) => {
          void addProductToCart(product, 1, instance);
        },
      }),
    [openProductDetail, addProductToCart]
  );

  useEffect(() => () => disambiguator.cancel(), [disambiguator]);

  const handleClickInstance = useCallback(
    (instance: ShelfInstance, product: Product) => {
      disambiguator.registerClick({ instance, product });
    },
    [disambiguator]
  );

  const handleLocateProduct = useCallback(
    (product: Product) => {
      setLocatedSku(product.sku);
      const focus = layoutInfoRef.current.skuFocusPoints[product.sku];
      if (focus) {
        teleportTo(focus.lookFrom, focus.yaw, -0.08);
      }
    },
    [setLocatedSku, teleportTo]
  );

  const handleResetPosition = useCallback(() => {
    teleportTo([0, 1.68, 12.6], 0, -0.04);
  }, [teleportTo]);

  const handleLayoutReady = useCallback(
    (info: {
      instances: ShelfInstance[];
      skuFocusPoints: Record<string, { position: [number, number, number]; lookFrom: [number, number, number]; yaw: number }>;
    }) => {
      layoutInfoRef.current = info;
    },
    []
  );

  const handlePositionUpdate = useCallback(
    (pos: [number, number, number], yaw: number, pitch: number) => {
      positionRef.current = { pos, yaw, pitch };
    },
    []
  );

  // Expose deterministic debug/test bridge for Playwright E2E, Visual QA & Performance benchmarking
  useEffect(() => {
    window.__IMMERSIVEMART_DEBUG__ = {
      teleport: (pos, yaw, pitch = -0.05) => teleportTo(pos, yaw, pitch),
      getPosition: () => positionRef.current,
      getTelemetry: () => telemetryRef.current,
      getCartSummary: () => {
        const s = useStoreApp.getState();
        return {
          totalItems: s.totalItems,
          totalAmount: s.totalAmount,
          skus: s.cartItems.map((i) => i.sku),
        };
      },
      getProductsCount: () => useStoreApp.getState().products.length,
      getInstancesCount: () => layoutInfoRef.current.instances.length,
      getActiveTransfersCount: () => useStoreApp.getState().activeTransfers.length,
      setQuality: (preset) => setQualityPreset(preset),
      hoverSku: (sku) => {
        if (!sku) {
          setHovered(null, null);
          return true;
        }
        const s = useStoreApp.getState();
        const product = s.products.find((p) => p.sku === sku);
        const pickedSet = new Set(s.pickedInstanceIds);
        const inst = layoutInfoRef.current.instances.find((i) => i.sku === sku && !pickedSet.has(i.instanceId));
        if (!product || !inst) return false;
        setHovered(inst, product);
        return true;
      },
      singleClickSku: (sku) => {
        const s = useStoreApp.getState();
        const product = s.products.find((p) => p.sku === sku);
        const pickedSet = new Set(s.pickedInstanceIds);
        const inst = layoutInfoRef.current.instances.find((i) => i.sku === sku && !pickedSet.has(i.instanceId));
        if (!product || !inst) return false;
        openProductDetail(product, inst);
        return true;
      },
      doubleClickSku: async (sku) => {
        const s = useStoreApp.getState();
        const product = s.products.find((p) => p.sku === sku);
        const pickedSet = new Set(s.pickedInstanceIds);
        const inst = layoutInfoRef.current.instances.find((i) => i.sku === sku && !pickedSet.has(i.instanceId));
        if (!product || !inst) return false;
        return addProductToCart(product, 1, inst);
      },
      locateSku: (sku) => {
        if (!sku) {
          setLocatedSku(null);
          return;
        }
        const prod = useStoreApp.getState().products.find((p) => p.sku === sku);
        if (prod) handleLocateProduct(prod);
      },
    };
    return () => {
      delete window.__IMMERSIVEMART_DEBUG__;
    };
  }, [teleportTo, setQualityPreset, setHovered, openProductDetail, addProductToCart, setLocatedSku, handleLocateProduct]);

  const pickedSet = useMemo(() => new Set(pickedInstanceIds), [pickedInstanceIds]);
  const controlsDisabled =
    Boolean(inspectedProduct) ||
    cartDrawerOpen ||
    searchDrawerOpen ||
    checkoutModalOpen ||
    Boolean(lastOrderConfirmation) ||
    helpModalOpen;

  return (
    <main className="relative w-full h-full overflow-hidden bg-stone-950">
      {/* Live 3D Supermarket Viewport */}
      <div className="absolute inset-0" data-testid="supermarket-3d-viewport">
        <SupermarketScene
          fixtures={fixtures}
          placements={placements}
          products={products}
          cartItems={cartItems}
          pickedInstanceIds={pickedSet}
          hoveredInstance={hoveredInstance}
          locatedSku={locatedSku}
          activeTransfers={activeTransfers}
          quality={quality}
          pointerLockEnabled={pointerLockEnabled}
          controlsDisabled={controlsDisabled}
          teleportTarget={teleportTarget}
          touchStateRef={touchStateRef}
          telemetryRef={telemetryRef}
          onPointerLockChange={setPointerLockEnabled}
          onHoverInstance={setHovered}
          onClickInstance={handleClickInstance}
          onTransferComplete={completeTransfer}
          onOpenCart={() => setCartDrawerOpen(true)}
          onLayoutReady={handleLayoutReady}
          onPositionUpdate={handlePositionUpdate}
        />
      </div>

      {/* Minimal Architectural HUD & Overlays */}
      <StoreHud
        onResetPosition={handleResetPosition}
        showTouchControls={showTouchControls}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
      />
      <MobileTouchControls visible={showTouchControls && !controlsDisabled} touchStateRef={touchStateRef} />
      <ProductDetailDrawer />
      <CartDrawer />
      <CatalogSearchDrawer onLocateProduct={handleLocateProduct} />
      <CheckoutModal />
    </main>
  );
};
