import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Boxes, LayoutGrid, Lock, Package, ReceiptText, RefreshCw, Save } from "lucide-react";
import {
  formatCurrency,
  type OrderConfirmation,
  type Product,
  type ShelfPlacement,
  type StoreFixture,
} from "@immersive-mart/shared";
import { ActionButton, GlassPanel, StatusBadge } from "@immersive-mart/design-system";
import { apiClient } from "../api/client";

type AdminTab = "products" | "inventory" | "placements" | "orders";

export const AdminPage: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("products");

  const [products, setProducts] = useState<Product[]>([]);
  const [fixtures, setFixtures] = useState<StoreFixture[]>([]);
  const [placements, setPlacements] = useState<ShelfPlacement[]>([]);
  const [orders, setOrders] = useState<OrderConfirmation[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Editable buffers keyed by SKU
  const [priceEdits, setPriceEdits] = useState<Record<string, { price: string; discount: string; active: boolean }>>({});
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({});
  const [placementEdits, setPlacementEdits] = useState<
    Record<string, { fixtureCode: string; side: string; shelfLevel: number; slotIndex: number; facings: number; depthCount: number }>
  >({});

  const loadAll = async (u: string, p: string) => {
    setLoading(true);
    try {
      const [layout, orderList] = await Promise.all([
        apiClient.fetchStoreLayout(),
        apiClient.adminListOrders(u, p),
      ]);
      setProducts(layout.products);
      setFixtures(layout.fixtures);
      setPlacements(layout.placements);
      setOrders(orderList);

      const pMap: typeof priceEdits = {};
      const sMap: typeof stockEdits = {};
      for (const prod of layout.products) {
        pMap[prod.sku] = {
          price: prod.unitPrice.toFixed(2),
          discount: String(prod.discountPercent),
          active: prod.available,
        };
        sMap[prod.sku] = String(prod.inventoryQuantity);
      }
      const plMap: typeof placementEdits = {};
      for (const pl of layout.placements) {
        plMap[pl.sku] = {
          fixtureCode: pl.fixtureCode,
          side: pl.side,
          shelfLevel: pl.shelfLevel,
          slotIndex: pl.slotIndex,
          facings: pl.facings,
          depthCount: pl.depthCount,
        };
      }
      for (const prod of layout.products) {
        if (!plMap[prod.sku]) {
          plMap[prod.sku] = {
            fixtureCode: prod.fixtureCode || "GON-1",
            side: "front",
            shelfLevel: prod.shelfLevel ?? 1,
            slotIndex: 0,
            facings: 5,
            depthCount: 4,
          };
        }
      }
      setPriceEdits(pMap);
      setStockEdits(sMap);
      setPlacementEdits(plMap);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.body.style.overflow = "auto";
    return () => {
      document.body.style.overflow = "hidden";
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      await apiClient.adminVerify(username, password);
      setAuthenticated(true);
      await loadAll(username, password);
    } catch {
      setAuthError("Invalid administrator credentials or backend unavailable.");
    }
  };

  const handleSaveProduct = async (prod: Product) => {
    const edit = priceEdits[prod.sku];
    if (!edit) return;
    setStatusMsg(null);
    try {
      await apiClient.adminUpdateProduct(username, password, prod.sku, {
        name: prod.name,
        brand: prod.brand,
        unitPrice: parseFloat(edit.price),
        discountPercent: parseFloat(edit.discount),
        description: prod.description,
        active: edit.active,
      });
      setStatusMsg(`Updated product ${prod.sku} pricing & availability.`);
      await loadAll(username, password);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleSaveStock = async (sku: string) => {
    const qty = Number.parseInt(stockEdits[sku] ?? "", 10);
    if (!Number.isFinite(qty) || qty < 0) {
      setStatusMsg(`Please enter a valid non-negative integer stock quantity for ${sku}.`);
      return;
    }
    setStatusMsg(null);
    try {
      await apiClient.adminUpdateInventory(username, password, sku, qty);
      setStatusMsg(`Updated inventory for ${sku} to ${qty} units.`);
      await loadAll(username, password);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Inventory update failed");
    }
  };

  const handleSavePlacement = async (sku: string) => {
    const edit = placementEdits[sku];
    if (!edit) return;
    setStatusMsg(null);
    try {
      await apiClient.adminUpdatePlacement(username, password, { sku, ...edit });
      setStatusMsg(`Reassigned shelf placement for ${sku} to ${edit.fixtureCode} (tier ${edit.shelfLevel}).`);
      await loadAll(username, password);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Shelf assignment update failed");
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center p-4">
        <GlassPanel data-testid="admin-login-panel" className="max-w-md w-full p-7 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-400/40 flex items-center justify-center">
                <Lock className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">Store Administration</h1>
                <p className="text-xs text-stone-400">Verdant Market RBAC Management Portal</p>
              </div>
            </div>
            <Link to="/" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Store
            </Link>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs text-stone-400 mb-1">Admin Username</label>
              <input
                required
                data-testid="admin-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-stone-400 mb-1">Admin Password</label>
              <input
                required
                type="password"
                data-testid="admin-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-white/15 text-sm text-white"
              />
            </div>
            {authError && (
              <div data-testid="admin-auth-error" className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/40 text-xs text-rose-200">
                {authError}
              </div>
            )}
            <ActionButton type="submit" data-testid="admin-login-btn" className="w-full" size="lg">
              Sign In to Admin Portal
            </ActionButton>
          </form>
        </GlassPanel>
      </div>
    );
  }

  return (
    <div data-testid="admin-dashboard" className="min-h-screen bg-stone-950 text-stone-100 p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> Back to 3D Store
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white">Verdant Market — Administration</h1>
              <p className="text-xs text-stone-400">
                {products.length} SKUs · {placements.length} shelf assignments · {orders.length} persisted orders
              </p>
            </div>
          </div>

          <ActionButton variant="secondary" size="sm" onClick={() => loadAll(username, password)}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </ActionButton>
        </div>

        {statusMsg && (
          <div
            data-testid="admin-status-banner"
            className="px-4 py-2.5 rounded-xl bg-emerald-950/90 border border-emerald-500/40 text-sm text-emerald-100"
          >
            {statusMsg}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto">
          {(
            [
              ["products", "Products & Pricing", Package],
              ["inventory", "Inventory Stock", Boxes],
              ["placements", "Shelf Assignments", LayoutGrid],
              ["orders", "Customer Orders", ReceiptText],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              data-testid={`admin-tab-${id}`}
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeTab === id
                  ? "bg-emerald-600 text-white"
                  : "bg-white/5 text-stone-300 hover:bg-white/10"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Products & Pricing */}
        {activeTab === "products" && (
          <GlassPanel className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-stone-400">
                <tr>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Unit Price ($)</th>
                  <th className="p-3">Discount (%)</th>
                  <th className="p-3">Effective</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((prod) => {
                  const ed = priceEdits[prod.sku];
                  return (
                    <tr key={prod.sku} className="hover:bg-white/5">
                      <td className="p-3 font-mono text-xs text-emerald-300">{prod.sku}</td>
                      <td className="p-3">
                        <div className="font-medium text-white">{prod.name}</div>
                        <div className="text-xs text-stone-400">{prod.brand} · {prod.categoryName}</div>
                      </td>
                      <td className="p-3">
                        <input
                          data-testid={`admin-price-${prod.sku}`}
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={ed?.price ?? prod.unitPrice}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [prod.sku]: { ...prev[prod.sku], price: e.target.value },
                            }))
                          }
                          className="w-24 px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-sm text-white"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="1"
                          min="0"
                          max="90"
                          value={ed?.discount ?? prod.discountPercent}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [prod.sku]: { ...prev[prod.sku], discount: e.target.value },
                            }))
                          }
                          className="w-20 px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-sm text-white"
                        />
                      </td>
                      <td className="p-3 font-semibold text-emerald-300 tabular-nums">
                        {formatCurrency(prod.effectivePrice)}
                      </td>
                      <td className="p-3">
                        <ActionButton
                          size="sm"
                          data-testid={`admin-save-product-${prod.sku}`}
                          onClick={() => handleSaveProduct(prod)}
                        >
                          <Save className="w-3.5 h-3.5" /> Save
                        </ActionButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </GlassPanel>
        )}

        {/* Tab 2: Inventory Stock */}
        {activeTab === "inventory" && (
          <GlassPanel className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-stone-400">
                <tr>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Quantity On Hand</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((prod) => (
                  <tr key={prod.sku} className="hover:bg-white/5">
                    <td className="p-3 font-mono text-xs text-emerald-300">{prod.sku}</td>
                    <td className="p-3 text-white font-medium">{prod.name}</td>
                    <td className="p-3">
                      <StatusBadge
                        label={prod.inventoryQuantity > 5 ? "Healthy" : prod.inventoryQuantity > 0 ? "Low Stock" : "Out"}
                        tone={prod.inventoryQuantity > 5 ? "success" : prod.inventoryQuantity > 0 ? "warning" : "danger"}
                      />
                    </td>
                    <td className="p-3">
                      <input
                        data-testid={`admin-stock-${prod.sku}`}
                        type="number"
                        min="0"
                        max="9999"
                        value={stockEdits[prod.sku] ?? String(prod.inventoryQuantity)}
                        onChange={(e) => setStockEdits((prev) => ({ ...prev, [prod.sku]: e.target.value }))}
                        className="w-24 px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-sm text-white"
                      />
                    </td>
                    <td className="p-3">
                      <ActionButton
                        size="sm"
                        data-testid={`admin-save-stock-${prod.sku}`}
                        onClick={() => handleSaveStock(prod.sku)}
                      >
                        <Save className="w-3.5 h-3.5" /> Update Stock
                      </ActionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassPanel>
        )}

        {/* Tab 3: Shelf Assignments */}
        {activeTab === "placements" && (
          <GlassPanel className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-stone-400">
                <tr>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Fixture</th>
                  <th className="p-3">Side</th>
                  <th className="p-3">Tier (0-3)</th>
                  <th className="p-3">Slot (0-2)</th>
                  <th className="p-3">Facings</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((prod) => {
                  const ed = placementEdits[prod.sku];
                  if (!ed) return null;
                  return (
                    <tr key={prod.sku} className="hover:bg-white/5">
                      <td className="p-3">
                        <div className="font-mono text-xs text-emerald-300">{prod.sku}</div>
                        <div className="text-xs text-stone-400">{prod.name}</div>
                      </td>
                      <td className="p-3">
                        <select
                          value={ed.fixtureCode}
                          onChange={(e) =>
                            setPlacementEdits((prev) => ({
                              ...prev,
                              [prod.sku]: { ...prev[prod.sku], fixtureCode: e.target.value },
                            }))
                          }
                          className="px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-xs text-white"
                        >
                          {fixtures
                            .filter((f) => f.fixtureType !== "checkout_counter" && f.fixtureType !== "cart_corral")
                            .map((f) => (
                              <option key={f.fixtureCode} value={f.fixtureCode}>
                                {f.fixtureCode} ({f.zoneName})
                              </option>
                            ))}
                        </select>
                      </td>
                      <td className="p-3">
                        <select
                          value={ed.side}
                          onChange={(e) =>
                            setPlacementEdits((prev) => ({
                              ...prev,
                              [prod.sku]: { ...prev[prod.sku], side: e.target.value },
                            }))
                          }
                          className="px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-xs text-white"
                        >
                          <option value="left">left</option>
                          <option value="right">right</option>
                          <option value="front">front</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min="0"
                          max="3"
                          value={ed.shelfLevel}
                          onChange={(e) =>
                            setPlacementEdits((prev) => ({
                              ...prev,
                              [prod.sku]: { ...prev[prod.sku], shelfLevel: Number(e.target.value) },
                            }))
                          }
                          className="w-16 px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-xs text-white"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min="0"
                          max="2"
                          value={ed.slotIndex}
                          onChange={(e) =>
                            setPlacementEdits((prev) => ({
                              ...prev,
                              [prod.sku]: { ...prev[prod.sku], slotIndex: Number(e.target.value) },
                            }))
                          }
                          className="w-16 px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-xs text-white"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min="1"
                          max="8"
                          value={ed.facings}
                          onChange={(e) =>
                            setPlacementEdits((prev) => ({
                              ...prev,
                              [prod.sku]: { ...prev[prod.sku], facings: Number(e.target.value) },
                            }))
                          }
                          className="w-16 px-2 py-1 rounded-lg bg-stone-900 border border-white/15 text-xs text-white"
                        />
                      </td>
                      <td className="p-3">
                        <ActionButton size="sm" onClick={() => handleSavePlacement(prod.sku)}>
                          <Save className="w-3.5 h-3.5" /> Assign
                        </ActionButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </GlassPanel>
        )}

        {/* Tab 4: Customer Orders */}
        {activeTab === "orders" && (
          <GlassPanel className="overflow-x-auto">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-stone-400 text-sm">
                No customer orders recorded yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-stone-400">
                  <tr>
                    <th className="p-3">Order Ref</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Delivery</th>
                    <th className="p-3">Items</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {orders.map((ord) => (
                    <tr key={ord.orderReference} data-testid={`admin-order-${ord.orderReference}`} className="hover:bg-white/5">
                      <td className="p-3 font-mono text-xs text-emerald-300">{ord.orderReference}</td>
                      <td className="p-3">
                        <div className="font-medium text-white">{ord.customerName}</div>
                        <div className="text-xs text-stone-400">{ord.customerEmail}</div>
                      </td>
                      <td className="p-3 text-xs text-stone-300">
                        <div>{ord.deliveryMethod}</div>
                        <div className="text-stone-400">{ord.shippingAddress}</div>
                      </td>
                      <td className="p-3 text-xs text-stone-300">
                        {ord.items.map((it) => `${it.quantity}× ${it.sku}`).join(", ")}
                      </td>
                      <td className="p-3">
                        <StatusBadge label={ord.paymentStatus} tone="success" />
                      </td>
                      <td className="p-3 font-bold text-emerald-300 tabular-nums">
                        {formatCurrency(ord.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </GlassPanel>
        )}
      </div>
    </div>
  );
};
