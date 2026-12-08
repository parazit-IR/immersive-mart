export type ProductArchetype =
  | "milk_gable_carton"
  | "glass_bottle_tall"
  | "beverage_can_sleek"
  | "cereal_box_beveled"
  | "yogurt_tub_lidded"
  | "jar_glass_lidded"
  | "standup_pouch"
  | "egg_carton_molded"
  | "cheese_butter_block"
  | "produce_round"
  | "produce_bunch"
  | "bakery_loaf";

export type FixtureType =
  | "gondola"
  | "dairy_fridge"
  | "glass_freezer"
  | "produce_island"
  | "checkout_counter"
  | "cart_corral";

export type GraphicsPreset = "low" | "medium" | "high" | "ultra";

export type DeliveryMethod = "STANDARD" | "EXPRESS" | "PICKUP";

export interface QualityConfig {
  preset: GraphicsPreset;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  floorReflector: boolean;
  reflectorResolution: number;
  postProcessing: boolean;
  bloomIntensity: number;
  ambientOcclusion: boolean;
  maxDrawDistance: number;
}

export const QUALITY_PRESETS: Record<GraphicsPreset, QualityConfig> = {
  low: {
    preset: "low",
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    floorReflector: false,
    reflectorResolution: 0,
    postProcessing: false,
    bloomIntensity: 0,
    ambientOcclusion: false,
    maxDrawDistance: 42,
  },
  medium: {
    preset: "medium",
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    floorReflector: false,
    reflectorResolution: 0,
    postProcessing: true,
    bloomIntensity: 0.16,
    ambientOcclusion: false,
    maxDrawDistance: 55,
  },
  high: {
    preset: "high",
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    floorReflector: true,
    reflectorResolution: 512,
    postProcessing: true,
    bloomIntensity: 0.22,
    ambientOcclusion: true,
    maxDrawDistance: 70,
  },
  ultra: {
    preset: "ultra",
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    floorReflector: true,
    reflectorResolution: 1024,
    postProcessing: true,
    bloomIntensity: 0.26,
    ambientOcclusion: true,
    maxDrawDistance: 90,
  },
};

export interface Category {
  id: number;
  slug: string;
  name: string;
  departmentZone: string;
  aisleLabel: string;
  displayOrder: number;
  accentColor: string;
}

export interface ProductDimensionsCm {
  width: number;
  height: number;
  depth: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  unitPrice: number;
  discountPercent: number;
  effectivePrice: number;
  description: string;
  weightVolume: string;
  ingredients: string;
  available: boolean;
  inventoryQuantity: number;
  imageUrl: string;
  modelUrl: string;
  textureUrl: string;
  archetype: ProductArchetype;
  packageColorHex: string;
  accentColorHex: string;
  dimensionsCm: ProductDimensionsCm;
  aisleLabel: string;
  fixtureCode: string;
  shelfLevel: number;
}

export interface StoreFixture {
  fixtureCode: string;
  fixtureType: FixtureType;
  zoneName: string;
  aisleNumber: number;
  posX: number;
  posY: number;
  posZ: number;
  rotY: number;
  widthM: number;
  heightM: number;
  depthM: number;
}

export interface ShelfPlacement {
  id: number;
  sku: string;
  fixtureCode: string;
  side: "left" | "right" | "front";
  shelfLevel: number; // 0..3
  slotIndex: number;  // 0..3 along fixture length
  facings: number;    // columns across slot
  depthCount: number; // rows deep
}

export interface ShelfInstance {
  instanceId: string;
  sku: string;
  fixtureCode: string;
  aisleLabel: string;
  shelfLevel: number;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  normal: [number, number, number];
  picked: boolean;
}

export interface StoreLayoutResponse {
  categories: Category[];
  fixtures: StoreFixture[];
  placements: ShelfPlacement[];
  products: Product[];
}

export interface CartItem {
  sku: string;
  name: string;
  brand: string;
  categoryName: string;
  unitPrice: number;
  discountPercent: number;
  effectiveUnitPrice: number;
  quantity: number;
  lineSubtotal: number;
  lineDiscount: number;
  lineTotal: number;
  imageUrl: string;
  archetype: ProductArchetype;
  packageColorHex: string;
  accentColorHex: string;
  textureUrl: string;
  dimensionsCm: ProductDimensionsCm;
  availableStock: number;
  aisleLabel: string;
}

export interface CartStatePayload {
  sessionToken: string;
  items: CartItem[];
  totalItems: number;
  subtotalAmount: number;
  discountAmount: number;
  totalAmount: number;
}

export interface CheckoutRequest {
  sessionToken: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingStreet: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: "CARD" | "DIGITAL_WALLET";
  cardHolderName: string;
  cardLastFour: string;
  paymentToken?: string;
}

export interface OrderLineItem {
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  lineTotal: number;
}

export interface OrderConfirmation {
  orderReference: string;
  orderStatus: string;
  paymentStatus: string;
  paymentProvider: string;
  paymentReference: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  deliveryMethod: DeliveryMethod;
  subtotalAmount: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  createdAt: string;
  items: OrderLineItem[];
}

export interface CameraWaypoint {
  id: string;
  label: string;
  position: [number, number, number];
  yaw: number;
  pitch: number;
}

export const STORE_WAYPOINTS: CameraWaypoint[] = [
  { id: "entrance", label: "Entrance", position: [0, 1.68, 12.6], yaw: 0, pitch: -0.04 },
  { id: "produce", label: "Fresh Produce", position: [-7.8, 1.68, 11.4], yaw: 0.12, pitch: -0.1 },
  { id: "aisle-1", label: "Aisle 1 · Pantry", position: [-4.0, 1.68, 4.4], yaw: 0, pitch: -0.05 },
  { id: "aisle-2", label: "Aisle 2 · Breakfast", position: [0.0, 1.68, 4.4], yaw: 0, pitch: -0.05 },
  { id: "aisle-3", label: "Aisle 3 · Beverages", position: [4.0, 1.68, 4.4], yaw: 0, pitch: -0.05 },
  { id: "dairy", label: "Dairy & Chilled", position: [-1.5, 1.68, -9.8], yaw: 0, pitch: -0.05 },
  { id: "beverages-coolers", label: "Coolers & Frozen", position: [9.4, 1.68, 2.2], yaw: -Math.PI / 2, pitch: -0.06 },
  { id: "checkout", label: "Checkout", position: [2.2, 1.68, 11.6], yaw: -0.78, pitch: -0.08 },
];
