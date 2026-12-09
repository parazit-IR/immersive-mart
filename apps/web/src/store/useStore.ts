import { create } from "zustand";
import {
  calculateCartSummary,
  calculateLinePricing,
  fromCents,
  QUALITY_PRESETS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_SHELF_PLACEMENTS,
  STORE_FIXTURES,
  type CartItem,
  type Category,
  type CheckoutRequest,
  type GraphicsPreset,
  type OrderConfirmation,
  type Product,
  type QualityConfig,
  type ShelfInstance,
  type ShelfPlacement,
  type StoreFixture,
} from "@immersive-mart/shared";
import type { ActiveFlightTransfer } from "@immersive-mart/three-engine";
import { apiClient } from "../api/client";

const SESSION_TOKEN_KEY = "immersivemart_session_token_v1";
const LOCAL_CART_FALLBACK_KEY = "immersivemart_local_cart_v1";
const QUALITY_KEY = "immersivemart_quality_preset_v1";

function getOrCreateSessionToken(): string {
  try {
    let token = localStorage.getItem(SESSION_TOKEN_KEY);
    if (!token) {
      token = `im-${crypto.randomUUID()}`;
      localStorage.setItem(SESSION_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return `im-ephemeral-${Date.now()}`;
  }
}

function loadSavedQuality(): GraphicsPreset {
  try {
    const raw = localStorage.getItem(QUALITY_KEY);
    if (raw === "low" || raw === "medium" || raw === "high" || raw === "ultra") {
      return raw;
    }
  } catch {
    // ignore
  }
  return "high";
}

function saveLocalCartFallback(items: CartItem[]): void {
  try {
    localStorage.setItem(LOCAL_CART_FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function loadLocalCartFallback(): CartItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_CART_FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: "success" | "error" | "info";
}

interface StoreAppState {
  sessionToken: string;
  backendConnected: boolean;
  loading: boolean;
  categories: Category[];
  fixtures: StoreFixture[];
  placements: ShelfPlacement[];
  products: Product[];

  // Cart state (single source of truth for physical 3D trolley)
  cartItems: CartItem[];
  totalItems: number;
  subtotalAmount: number;
  discountAmount: number;
  totalAmount: number;

  // 3D interaction state
  pickedInstanceIds: string[];
  hoveredInstance: ShelfInstance | null;
  hoveredProduct: Product | null;
  inspectedProduct: Product | null;
  inspectedInstance: ShelfInstance | null;
  locatedSku: string | null;
  activeTransfers: ActiveFlightTransfer[];

  // UI Overlays & Navigation
  cartDrawerOpen: boolean;
  searchDrawerOpen: boolean;
  checkoutModalOpen: boolean;
  helpModalOpen: boolean;
  lastOrderConfirmation: OrderConfirmation | null;
  pointerLockEnabled: boolean;
  qualityPreset: GraphicsPreset;
  quality: QualityConfig;
  teleportTarget: { position: [number, number, number]; yaw: number; pitch: number; seq: number } | null;
  toasts: ToastNotice[];

  // Actions
  bootstrap: () => Promise<void>;
  refreshStoreLayout: () => Promise<void>;
  setQualityPreset: (preset: GraphicsPreset) => void;
  setPointerLockEnabled: (locked: boolean) => void;
  teleportTo: (position: [number, number, number], yaw: number, pitch?: number) => void;
  setHovered: (instance: ShelfInstance | null, product: Product | null) => void;
  openProductDetail: (product: Product, instance?: ShelfInstance | null) => void;
  closeProductDetail: () => void;
  setLocatedSku: (sku: string | null) => void;
  setCartDrawerOpen: (open: boolean) => void;
  setSearchDrawerOpen: (open: boolean) => void;
  setCheckoutModalOpen: (open: boolean) => void;
  setHelpModalOpen: (open: boolean) => void;
  clearOrderConfirmation: () => void;
  pushToast: (message: string, tone?: ToastNotice["tone"]) => void;
  dismissToast: (id: string) => void;

  // Shopping Cart Mutations
  addProductToCart: (product: Product, quantity: number, sourceInstance?: ShelfInstance | null) => Promise<boolean>;
  updateCartQuantity: (sku: string, quantity: number) => Promise<void>;
  removeCartItem: (sku: string) => Promise<void>;
  clearCart: () => Promise<void>;
  completeTransfer: (transferId: string) => void;
  submitCheckout: (request: Omit<CheckoutRequest, "sessionToken">) => Promise<OrderConfirmation>;
}

function buildCartItemFromProduct(product: Product, quantity: number): CartItem {
  const lp = calculateLinePricing(product.unitPrice, product.discountPercent, quantity);
  return {
    sku: product.sku,
    name: product.name,
    brand: product.brand,
    categoryName: product.categoryName,
    unitPrice: product.unitPrice,
    discountPercent: product.discountPercent,
    effectiveUnitPrice: fromCents(lp.effectiveUnitPriceCents),
    quantity,
    lineSubtotal: fromCents(lp.lineSubtotalCents),
    lineDiscount: fromCents(lp.lineDiscountCents),
    lineTotal: fromCents(lp.lineTotalCents),
    imageUrl: product.imageUrl,
    archetype: product.archetype,
    packageColorHex: product.packageColorHex,
    accentColorHex: product.accentColorHex,
    textureUrl: product.textureUrl,
    dimensionsCm: product.dimensionsCm,
    availableStock: product.inventoryQuantity,
    aisleLabel: product.aisleLabel,
  };
}

function recalculateTotals(items: CartItem[]) {
  const s = calculateCartSummary(
    items.map((it) => ({
      unitPrice: it.unitPrice,
      discountPercent: it.discountPercent,
      quantity: it.quantity,
    }))
  );
  return {
    cartItems: items,
    totalItems: s.totalItems,
    subtotalAmount: s.subtotalAmount,
    discountAmount: s.discountAmount,
    totalAmount: s.totalAmount,
  };
}

const initialQuality = loadSavedQuality();

export const useStoreApp = create<StoreAppState>((set, get) => ({
  sessionToken: getOrCreateSessionToken(),
  backendConnected: false,
  loading: true,
  categories: SEED_CATEGORIES,
  fixtures: STORE_FIXTURES,
  placements: SEED_SHELF_PLACEMENTS,
  products: SEED_PRODUCTS,

  cartItems: [],
  totalItems: 0,
  subtotalAmount: 0,
  discountAmount: 0,
  totalAmount: 0,

  pickedInstanceIds: [],
  hoveredInstance: null,
  hoveredProduct: null,
  inspectedProduct: null,
  inspectedInstance: null,
  locatedSku: null,
  activeTransfers: [],

  cartDrawerOpen: false,
  searchDrawerOpen: false,
  checkoutModalOpen: false,
  helpModalOpen: false,
  lastOrderConfirmation: null,
  pointerLockEnabled: false,
  qualityPreset: initialQuality,
  quality: QUALITY_PRESETS[initialQuality],
  teleportTarget: null,
  toasts: [],

  bootstrap: async () => {
    const token = get().sessionToken;
    try {
      const [layout, cart] = await Promise.all([
        apiClient.fetchStoreLayout(),
        apiClient.getCart(token),
      ]);
      set({
        backendConnected: true,
        loading: false,
        categories: layout.categories,
        fixtures: layout.fixtures,
        placements: layout.placements,
        products: layout.products,
        cartItems: cart.items,
        totalItems: cart.totalItems,
        subtotalAmount: cart.subtotalAmount,
        discountAmount: cart.discountAmount,
        totalAmount: cart.totalAmount,
      });
      saveLocalCartFallback(cart.items);
    } catch {
      // Standalone frontend fallback (used during early walking-skeleton tests when backend is stopped)
      const fallbackItems = loadLocalCartFallback();
      set({
        backendConnected: false,
        loading: false,
        ...recalculateTotals(fallbackItems),
      });
    }
  },

  refreshStoreLayout: async () => {
    try {
      const layout = await apiClient.fetchStoreLayout();
      set({
        backendConnected: true,
        categories: layout.categories,
        fixtures: layout.fixtures,
        placements: layout.placements,
        products: layout.products,
      });
    } catch {
      // keep existing state
    }
  },

  setQualityPreset: (preset) => {
    try {
      localStorage.setItem(QUALITY_KEY, preset);
    } catch {
      // ignore
    }
    set({ qualityPreset: preset, quality: QUALITY_PRESETS[preset] });
  },

  setPointerLockEnabled: (locked) => set({ pointerLockEnabled: locked }),

  teleportTo: (position, yaw, pitch = -0.05) =>
    set((s) => ({
      teleportTarget: { position, yaw, pitch, seq: (s.teleportTarget?.seq ?? 0) + 1 },
    })),

  setHovered: (instance, product) => set({ hoveredInstance: instance, hoveredProduct: product }),

  openProductDetail: (product, instance = null) =>
    set({
      inspectedProduct: product,
      inspectedInstance: instance,
      pointerLockEnabled: false,
    }),

  closeProductDetail: () => set({ inspectedProduct: null, inspectedInstance: null }),

  setLocatedSku: (sku) => set({ locatedSku: sku }),
  setCartDrawerOpen: (open) => set({ cartDrawerOpen: open, pointerLockEnabled: open ? false : get().pointerLockEnabled }),
  setSearchDrawerOpen: (open) => set({ searchDrawerOpen: open, pointerLockEnabled: open ? false : get().pointerLockEnabled }),
  setCheckoutModalOpen: (open) => set({ checkoutModalOpen: open, cartDrawerOpen: open ? false : get().cartDrawerOpen, pointerLockEnabled: false }),
  setHelpModalOpen: (open) => set({ helpModalOpen: open }),
  clearOrderConfirmation: () => set({ lastOrderConfirmation: null }),

  pushToast: (message, tone = "success") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3400);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  addProductToCart: async (product, quantity, sourceInstance = null) => {
    const qty = Math.max(1, Math.floor(quantity));
    const existing = get().cartItems.find((i) => i.sku === product.sku);
    const desiredQty = (existing?.quantity ?? 0) + qty;

    if (!product.available || product.inventoryQuantity <= 0) {
      get().pushToast(`${product.name} is currently out of stock.`, "error");
      return false;
    }
    if (desiredQty > product.inventoryQuantity) {
      get().pushToast(
        `Only ${product.inventoryQuantity} unit${product.inventoryQuantity === 1 ? "" : "s"} of ${product.name} available in stock.`,
        "error"
      );
      return false;
    }

    // Trigger genuine 3D Shelf-to-Cart flight animation if we have a 3D shelf origin
    let createdTransferId: string | null = null;
    if (sourceInstance) {
      createdTransferId = `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const transfer: ActiveFlightTransfer = {
        transferId: createdTransferId,
        sku: product.sku,
        archetype: product.archetype,
        textureUrl: product.textureUrl,
        startPosition: sourceInstance.position,
        startRotation: sourceInstance.rotation,
        shelfNormal: sourceInstance.normal,
        scale: sourceInstance.scale,
        startedAtMs: performance.now(),
        durationMs: 680,
      };
      set((s) => ({
        pickedInstanceIds: [...s.pickedInstanceIds, sourceInstance.instanceId],
        activeTransfers: [...s.activeTransfers, transfer],
        hoveredInstance: s.hoveredInstance?.instanceId === sourceInstance.instanceId ? null : s.hoveredInstance,
        hoveredProduct: s.hoveredInstance?.instanceId === sourceInstance.instanceId ? null : s.hoveredProduct,
      }));
    }

    if (get().backendConnected) {
      try {
        const cart = await apiClient.addCartItem(get().sessionToken, product.sku, qty);
        set({
          cartItems: cart.items,
          totalItems: cart.totalItems,
          subtotalAmount: cart.subtotalAmount,
          discountAmount: cart.discountAmount,
          totalAmount: cart.totalAmount,
        });
        saveLocalCartFallback(cart.items);
        get().pushToast(`Added ${qty} × ${product.name} to cart`, "success");
        return true;
      } catch (err) {
        // Roll back optimistic shelf hide & flight transfer so physical/logical state stay strictly synchronized
        if (sourceInstance) {
          set((s) => ({
            pickedInstanceIds: s.pickedInstanceIds.filter((id) => id !== sourceInstance.instanceId),
            activeTransfers: createdTransferId
              ? s.activeTransfers.filter((t) => t.transferId !== createdTransferId)
              : s.activeTransfers,
          }));
        }
        const message = err instanceof Error ? err.message : "Could not add item to cart";
        get().pushToast(message, "error");
        return false;
      }
    }

    // Offline / local fallback
    const nextItems = existing
      ? get().cartItems.map((it) =>
          it.sku === product.sku ? buildCartItemFromProduct(product, desiredQty) : it
        )
      : [...get().cartItems, buildCartItemFromProduct(product, qty)];
    const totals = recalculateTotals(nextItems);
    set(totals);
    saveLocalCartFallback(nextItems);
    get().pushToast(`Added ${qty} × ${product.name} to cart`, "success");
    return true;
  },

  updateCartQuantity: async (sku, quantity) => {
    if (quantity <= 0) {
      await get().removeCartItem(sku);
      return;
    }
    const product = get().products.find((p) => p.sku === sku);
    if (product && quantity > product.inventoryQuantity) {
      get().pushToast(`Maximum available stock is ${product.inventoryQuantity}.`, "error");
      return;
    }

    if (get().backendConnected) {
      try {
        const cart = await apiClient.updateCartItem(get().sessionToken, sku, quantity);
        set({
          cartItems: cart.items,
          totalItems: cart.totalItems,
          subtotalAmount: cart.subtotalAmount,
          discountAmount: cart.discountAmount,
          totalAmount: cart.totalAmount,
        });
        saveLocalCartFallback(cart.items);
        return;
      } catch (err) {
        get().pushToast(err instanceof Error ? err.message : "Failed to update quantity", "error");
        return;
      }
    }

    if (!product) return;
    const nextItems = get().cartItems.map((it) =>
      it.sku === sku ? buildCartItemFromProduct(product, quantity) : it
    );
    set(recalculateTotals(nextItems));
    saveLocalCartFallback(nextItems);
  },

  removeCartItem: async (sku) => {
    if (get().backendConnected) {
      try {
        const cart = await apiClient.removeCartItem(get().sessionToken, sku);
        set((s) => ({
          cartItems: cart.items,
          totalItems: cart.totalItems,
          subtotalAmount: cart.subtotalAmount,
          discountAmount: cart.discountAmount,
          totalAmount: cart.totalAmount,
          pickedInstanceIds: s.pickedInstanceIds.filter((id) => !id.startsWith(`${sku}@`)),
        }));
        saveLocalCartFallback(cart.items);
        return;
      } catch (err) {
        get().pushToast(err instanceof Error ? err.message : "Failed to remove item", "error");
        return;
      }
    }

    const nextItems = get().cartItems.filter((it) => it.sku !== sku);
    set((s) => ({
      ...recalculateTotals(nextItems),
      pickedInstanceIds: s.pickedInstanceIds.filter((id) => !id.startsWith(`${sku}@`)),
    }));
    saveLocalCartFallback(nextItems);
  },

  clearCart: async () => {
    if (get().backendConnected) {
      try {
        const cart = await apiClient.clearCart(get().sessionToken);
        set({
          cartItems: cart.items,
          totalItems: cart.totalItems,
          subtotalAmount: cart.subtotalAmount,
          discountAmount: cart.discountAmount,
          totalAmount: cart.totalAmount,
          pickedInstanceIds: [],
        });
        saveLocalCartFallback([]);
        return;
      } catch (err) {
        get().pushToast(err instanceof Error ? err.message : "Failed to clear cart", "error");
        return;
      }
    }
    set({ ...recalculateTotals([]), pickedInstanceIds: [] });
    saveLocalCartFallback([]);
  },

  completeTransfer: (transferId) =>
    set((s) => ({
      activeTransfers: s.activeTransfers.filter((t) => t.transferId !== transferId),
    })),

  submitCheckout: async (request) => {
    const idempotencyKey = `idem-${crypto.randomUUID()}`;
    const fullReq: CheckoutRequest = {
      ...request,
      sessionToken: get().sessionToken,
    };
    const confirmation = await apiClient.checkout(fullReq, idempotencyKey);
    set({
      lastOrderConfirmation: confirmation,
      checkoutModalOpen: false,
      cartDrawerOpen: false,
      cartItems: [],
      totalItems: 0,
      subtotalAmount: 0,
      discountAmount: 0,
      totalAmount: 0,
      pickedInstanceIds: [],
    });
    saveLocalCartFallback([]);
    await get().refreshStoreLayout();
    get().pushToast(`Order ${confirmation.orderReference} confirmed!`, "success");
    return confirmation;
  },
}));
