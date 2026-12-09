import type {
  CartStatePayload,
  Category,
  CheckoutRequest,
  OrderConfirmation,
  Product,
  ShelfPlacement,
  StoreLayoutResponse,
} from "@immersive-mart/shared";

const API_BASE = "/api/v1";

export class ApiError extends Error {
  public readonly status: number;
  public readonly detail: string;

  constructor(status: number, message: string, detail?: string) {
    super(message);
    this.status = status;
    this.detail = detail || message;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    let detail = msg;
    try {
      const body = await res.json();
      msg = body.title || body.message || msg;
      detail = body.detail || body.message || msg;
    } catch {
      // ignore non-JSON errors
    }
    throw new ApiError(res.status, msg, detail);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const apiClient = {
  async fetchStoreLayout(): Promise<StoreLayoutResponse> {
    return requestJson<StoreLayoutResponse>(`${API_BASE}/store-layout`);
  },

  async fetchCategories(): Promise<Category[]> {
    return requestJson<Category[]>(`${API_BASE}/categories`);
  },

  async fetchProducts(params?: {
    q?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    inStockOnly?: boolean;
    discountedOnly?: boolean;
    sort?: string;
  }): Promise<Product[]> {
    const sp = new URLSearchParams();
    if (params?.q) sp.set("q", params.q);
    if (params?.category) sp.set("category", params.category);
    if (params?.minPrice !== undefined) sp.set("minPrice", String(params.minPrice));
    if (params?.maxPrice !== undefined) sp.set("maxPrice", String(params.maxPrice));
    if (params?.inStockOnly) sp.set("inStockOnly", "true");
    if (params?.discountedOnly) sp.set("discountedOnly", "true");
    if (params?.sort) sp.set("sort", params.sort);
    const qs = sp.toString();
    return requestJson<Product[]>(`${API_BASE}/products${qs ? `?${qs}` : ""}`);
  },

  async getCart(sessionToken: string): Promise<CartStatePayload> {
    return requestJson<CartStatePayload>(`${API_BASE}/carts/${encodeURIComponent(sessionToken)}`);
  },

  async addCartItem(sessionToken: string, sku: string, quantity: number): Promise<CartStatePayload> {
    return requestJson<CartStatePayload>(`${API_BASE}/carts/${encodeURIComponent(sessionToken)}/items`, {
      method: "POST",
      body: JSON.stringify({ sku, quantity }),
    });
  },

  async updateCartItem(sessionToken: string, sku: string, quantity: number): Promise<CartStatePayload> {
    return requestJson<CartStatePayload>(
      `${API_BASE}/carts/${encodeURIComponent(sessionToken)}/items/${encodeURIComponent(sku)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      }
    );
  },

  async removeCartItem(sessionToken: string, sku: string): Promise<CartStatePayload> {
    return requestJson<CartStatePayload>(
      `${API_BASE}/carts/${encodeURIComponent(sessionToken)}/items/${encodeURIComponent(sku)}`,
      { method: "DELETE" }
    );
  },

  async clearCart(sessionToken: string): Promise<CartStatePayload> {
    return requestJson<CartStatePayload>(`${API_BASE}/carts/${encodeURIComponent(sessionToken)}`, {
      method: "DELETE",
    });
  },

  async checkout(payload: CheckoutRequest, idempotencyKey: string): Promise<OrderConfirmation> {
    return requestJson<OrderConfirmation>(`${API_BASE}/checkout`, {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    });
  },

  async getOrder(orderReference: string, sessionToken: string): Promise<OrderConfirmation> {
    return requestJson<OrderConfirmation>(`${API_BASE}/orders/${encodeURIComponent(orderReference)}`, {
      headers: { "X-Session-Token": sessionToken },
    });
  },

  // --- Admin Endpoints (HTTP Basic Auth verified by Spring Security ROLE_ADMIN) ---
  adminHeaders(username: string, password: string): Record<string, string> {
    return {
      Authorization: `Basic ${btoa(`${username}:${password}`)}`,
    };
  },

  async adminVerify(username: string, password: string): Promise<{ authenticated: boolean; username: string }> {
    return requestJson(`${API_BASE}/admin/me`, {
      headers: this.adminHeaders(username, password),
    });
  },

  async adminListOrders(username: string, password: string): Promise<OrderConfirmation[]> {
    return requestJson<OrderConfirmation[]>(`${API_BASE}/admin/orders`, {
      headers: this.adminHeaders(username, password),
    });
  },

  async adminUpdateProduct(
    username: string,
    password: string,
    sku: string,
    update: {
      name: string;
      brand: string;
      unitPrice: number;
      discountPercent: number;
      description: string;
      active: boolean;
    }
  ): Promise<Product> {
    return requestJson<Product>(`${API_BASE}/admin/products/${encodeURIComponent(sku)}`, {
      method: "PUT",
      headers: this.adminHeaders(username, password),
      body: JSON.stringify(update),
    });
  },

  async adminCreateProduct(
    username: string,
    password: string,
    payload: {
      sku: string;
      name: string;
      brand: string;
      categorySlug: string;
      unitPrice: number;
      discountPercent: number;
      description: string;
      weightVolume: string;
      ingredients: string;
      archetype: string;
      packageColorHex: string;
      accentColorHex: string;
      inventoryQuantity: number;
    }
  ): Promise<Product> {
    return requestJson<Product>(`${API_BASE}/admin/products`, {
      method: "POST",
      headers: this.adminHeaders(username, password),
      body: JSON.stringify(payload),
    });
  },

  async adminUpdateInventory(
    username: string,
    password: string,
    sku: string,
    quantityOnHand: number
  ): Promise<{ sku: string; quantityOnHand: number; available: boolean }> {
    return requestJson(`${API_BASE}/admin/inventory/${encodeURIComponent(sku)}`, {
      method: "PUT",
      headers: this.adminHeaders(username, password),
      body: JSON.stringify({ quantityOnHand }),
    });
  },

  async adminUpdatePlacement(
    username: string,
    password: string,
    payload: {
      sku: string;
      fixtureCode: string;
      side: string;
      shelfLevel: number;
      slotIndex: number;
      facings: number;
      depthCount: number;
    }
  ): Promise<ShelfPlacement> {
    return requestJson<ShelfPlacement>(`${API_BASE}/admin/placements`, {
      method: "PUT",
      headers: this.adminHeaders(username, password),
      body: JSON.stringify(payload),
    });
  },
};
