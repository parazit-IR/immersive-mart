import { computeEffectiveUnitPriceCents, fromCents } from "./pricing";
import type { Category, Product, ProductArchetype, ProductDimensionsCm, ShelfPlacement, StoreFixture } from "./types";

export const SEED_CATEGORIES: Category[] = [
  { id: 1, slug: "fresh-produce", name: "Fresh Produce", departmentZone: "Produce Plaza", aisleLabel: "Fresh Produce Plaza", displayOrder: 1, accentColor: "#2f855a" },
  { id: 2, slug: "dairy-eggs", name: "Dairy & Eggs", departmentZone: "Dairy Wall", aisleLabel: "Dairy & Chilled Wall", displayOrder: 2, accentColor: "#2b6cb0" },
  { id: 3, slug: "beverages", name: "Beverages", departmentZone: "East Coolers & Aisle 3", aisleLabel: "Aisle 3 · Beverages", displayOrder: 3, accentColor: "#0d9488" },
  { id: 4, slug: "pantry-pasta", name: "Pantry & Pasta", departmentZone: "Aisle 1", aisleLabel: "Aisle 1 · Pantry & Pasta", displayOrder: 4, accentColor: "#b45309" },
  { id: 5, slug: "breakfast-bakery", name: "Breakfast & Bakery", departmentZone: "Aisle 2", aisleLabel: "Aisle 2 · Breakfast & Bakery", displayOrder: 5, accentColor: "#9a3412" },
  { id: 6, slug: "snacks-frozen", name: "Snacks & Frozen", departmentZone: "Aisle 2 & East Freezers", aisleLabel: "Aisle 3 & Frozen", displayOrder: 6, accentColor: "#6d28d9" },
];

export const STORE_FIXTURES: StoreFixture[] = [
  // 4 Double-Sided Central Gondolas (creating 3 wide central aisles + 2 wide perimeter walkways)
  { fixtureCode: "GON-1", fixtureType: "gondola", zoneName: "Aisle 1 West", aisleNumber: 1, posX: -6.0, posY: 0, posZ: -2.0, rotY: 0, widthM: 1.05, heightM: 2.05, depthM: 9.2 },
  { fixtureCode: "GON-2", fixtureType: "gondola", zoneName: "Aisle 1 / Aisle 2", aisleNumber: 1, posX: -2.0, posY: 0, posZ: -2.0, rotY: 0, widthM: 1.05, heightM: 2.05, depthM: 9.2 },
  { fixtureCode: "GON-3", fixtureType: "gondola", zoneName: "Aisle 2 / Aisle 3", aisleNumber: 2, posX: 2.0, posY: 0, posZ: -2.0, rotY: 0, widthM: 1.05, heightM: 2.05, depthM: 9.2 },
  { fixtureCode: "GON-4", fixtureType: "gondola", zoneName: "Aisle 3 East", aisleNumber: 3, posX: 6.0, posY: 0, posZ: -2.0, rotY: 0, widthM: 1.05, heightM: 2.05, depthM: 9.2 },

  // Fresh Produce Wooden Display Islands (Front-Left Plaza)
  { fixtureCode: "PRD-1", fixtureType: "produce_island", zoneName: "Fresh Produce", aisleNumber: 0, posX: -9.5, posY: 0, posZ: 7.4, rotY: 0, widthM: 2.4, heightM: 0.92, depthM: 3.4 },
  { fixtureCode: "PRD-2", fixtureType: "produce_island", zoneName: "Fresh Produce", aisleNumber: 0, posX: -5.4, posY: 0, posZ: 7.4, rotY: 0, widthM: 2.4, heightM: 0.92, depthM: 3.4 },

  // Back Wall Open Multi-Deck Refrigerated Dairy Cabinets (facing +Z)
  { fixtureCode: "DRY-1", fixtureType: "dairy_fridge", zoneName: "Dairy & Chilled", aisleNumber: 4, posX: -5.2, posY: 0, posZ: -13.9, rotY: 0, widthM: 4.8, heightM: 2.25, depthM: 1.05 },
  { fixtureCode: "DRY-2", fixtureType: "dairy_fridge", zoneName: "Dairy & Chilled", aisleNumber: 4, posX: 0.0, posY: 0, posZ: -13.9, rotY: 0, widthM: 4.8, heightM: 2.25, depthM: 1.05 },
  { fixtureCode: "DRY-3", fixtureType: "dairy_fridge", zoneName: "Dairy & Chilled", aisleNumber: 4, posX: 5.2, posY: 0, posZ: -13.9, rotY: 0, widthM: 4.8, heightM: 2.25, depthM: 1.05 },

  // East Wall Glass-Door Commercial Beverage Coolers & Freezers (facing -X)
  { fixtureCode: "FRZ-1", fixtureType: "glass_freezer", zoneName: "Chilled Beverages", aisleNumber: 5, posX: 12.6, posY: 0, posZ: -4.8, rotY: -Math.PI / 2, widthM: 5.2, heightM: 2.25, depthM: 1.05 },
  { fixtureCode: "FRZ-2", fixtureType: "glass_freezer", zoneName: "Frozen Artisan", aisleNumber: 5, posX: 12.6, posY: 0, posZ: 1.2, rotY: -Math.PI / 2, widthM: 5.2, heightM: 2.25, depthM: 1.05 },

  // Checkout Plaza (Front-Right)
  { fixtureCode: "CHK-1", fixtureType: "checkout_counter", zoneName: "Checkout Lane 1", aisleNumber: 6, posX: 4.8, posY: 0, posZ: 9.2, rotY: 0, widthM: 1.1, heightM: 1.0, depthM: 3.2 },
  { fixtureCode: "CHK-2", fixtureType: "checkout_counter", zoneName: "Checkout Lane 2", aisleNumber: 6, posX: 7.8, posY: 0, posZ: 9.2, rotY: 0, widthM: 1.1, heightM: 1.0, depthM: 3.2 },
  { fixtureCode: "CHK-3", fixtureType: "checkout_counter", zoneName: "Checkout Lane 3", aisleNumber: 6, posX: 10.8, posY: 0, posZ: 9.2, rotY: 0, widthM: 1.1, heightM: 1.0, depthM: 3.2 },

  // Entrance Cart Corral
  { fixtureCode: "CRT-1", fixtureType: "cart_corral", zoneName: "Cart Bay", aisleNumber: 0, posX: -10.8, posY: 0, posZ: 13.0, rotY: 0, widthM: 2.6, heightM: 1.05, depthM: 2.2 },
];

interface RawProductSeed {
  id: number;
  sku: string;
  name: string;
  brand: string;
  categorySlug: string;
  unitPrice: number;
  discountPercent: number;
  description: string;
  weightVolume: string;
  ingredients: string;
  inventoryQuantity: number;
  archetype: ProductArchetype;
  packageColorHex: string;
  accentColorHex: string;
  dimensionsCm: ProductDimensionsCm;
  fixtureCode: string;
  side: "left" | "right" | "front";
  shelfLevel: number;
  slotIndex: number;
  facings: number;
  depthCount: number;
}

const RAW_PRODUCTS: RawProductSeed[] = [
  // --- FRESH PRODUCE (6 SKUs) ---
  {
    id: 1, sku: "PRD-APL-001", name: "Organic Honeycrisp Apples", brand: "Orchard Crest",
    categorySlug: "fresh-produce", unitPrice: 4.99, discountPercent: 10,
    description: "Crisp, honey-sweet organic Honeycrisp apples hand-harvested from high-altitude orchards.",
    weightVolume: "900g (4-Pack)", ingredients: "100% Certified Organic Honeycrisp Apples.",
    inventoryQuantity: 64, archetype: "produce_round", packageColorHex: "#c9342c", accentColorHex: "#f4d06f",
    dimensionsCm: { width: 12, height: 11, depth: 12 }, fixtureCode: "PRD-1", side: "front", shelfLevel: 0, slotIndex: 0, facings: 5, depthCount: 4,
  },
  {
    id: 2, sku: "PRD-BAN-002", name: "Fairtrade Cavendish Bananas", brand: "Sol Verde",
    categorySlug: "fresh-produce", unitPrice: 2.49, discountPercent: 0,
    description: "Naturally sweet, creamy golden Cavendish bananas sourced from Rainforest Alliance farms.",
    weightVolume: "1.0 kg Bunch", ingredients: "100% Organic Fairtrade Cavendish Bananas.",
    inventoryQuantity: 85, archetype: "produce_bunch", packageColorHex: "#e6be32", accentColorHex: "#5c7a29",
    dimensionsCm: { width: 18, height: 9, depth: 13 }, fixtureCode: "PRD-1", side: "front", shelfLevel: 0, slotIndex: 1, facings: 5, depthCount: 4,
  },
  {
    id: 3, sku: "PRD-AVO-003", name: "Ripe Hass Avocados (2-Pack)", brand: "Sierra Verde",
    categorySlug: "fresh-produce", unitPrice: 4.49, discountPercent: 15,
    description: "Rich, buttery Hass avocados ripened gently for immediate slicing or guacamole.",
    weightVolume: "420g (2 Count)", ingredients: "100% Hass Avocados.",
    inventoryQuantity: 48, archetype: "produce_round", packageColorHex: "#2d4c2b", accentColorHex: "#95b46a",
    dimensionsCm: { width: 11, height: 11, depth: 11 }, fixtureCode: "PRD-1", side: "front", shelfLevel: 0, slotIndex: 2, facings: 5, depthCount: 4,
  },
  {
    id: 4, sku: "PRD-TOM-004", name: "Heirloom Vine Tomatoes", brand: "Sunbeam Farms",
    categorySlug: "fresh-produce", unitPrice: 3.99, discountPercent: 0,
    description: "Aromatic cluster tomatoes ripened on the vine for bright acidity and deep sweetness.",
    weightVolume: "650g Cluster", ingredients: "100% Greenhouse Vine-Ripened Tomatoes.",
    inventoryQuantity: 52, archetype: "produce_round", packageColorHex: "#d63222", accentColorHex: "#386641",
    dimensionsCm: { width: 12, height: 10, depth: 12 }, fixtureCode: "PRD-2", side: "front", shelfLevel: 0, slotIndex: 0, facings: 5, depthCount: 4,
  },
  {
    id: 5, sku: "PRD-ORG-005", name: "Valencia Sweet Oranges", brand: "Citrus Grove",
    categorySlug: "fresh-produce", unitPrice: 5.29, discountPercent: 0,
    description: "Juicy, thin-skinned Valencia oranges bursting with bright citrus aroma.",
    weightVolume: "1.2 kg Net", ingredients: "100% Unwaxed Valencia Oranges.",
    inventoryQuantity: 70, archetype: "produce_round", packageColorHex: "#eb7a1c", accentColorHex: "#fef3c7",
    dimensionsCm: { width: 12, height: 11, depth: 12 }, fixtureCode: "PRD-2", side: "front", shelfLevel: 0, slotIndex: 1, facings: 5, depthCount: 4,
  },
  {
    id: 6, sku: "PRD-PEP-006", name: "Sweet Bell Pepper Trio", brand: "Meadow Greenhouse",
    categorySlug: "fresh-produce", unitPrice: 3.79, discountPercent: 0,
    description: "Crisp red, golden, and emerald greenhouse bell peppers harvested at peak sweetness.",
    weightVolume: "540g (3-Pack)", ingredients: "100% Sweet Bell Peppers (Red, Yellow, Green).",
    inventoryQuantity: 42, archetype: "produce_bunch", packageColorHex: "#3c8d40", accentColorHex: "#f59e0b",
    dimensionsCm: { width: 15, height: 11, depth: 11 }, fixtureCode: "PRD-2", side: "front", shelfLevel: 0, slotIndex: 2, facings: 5, depthCount: 4,
  },

  // --- DAIRY & EGGS (6 SKUs) ---
  {
    id: 7, sku: "DRY-MLK-007", name: "Alpine Meadow Whole Milk", brand: "Valais Creamery",
    categorySlug: "dairy-eggs", unitPrice: 3.89, discountPercent: 0,
    description: "Pasteurized grass-fed whole milk from high-pasture alpine herds, rich and velvety.",
    weightVolume: "1 Liter", ingredients: "100% Grade A Grass-Fed Whole Cow's Milk, Vitamin D3.",
    inventoryQuantity: 60, archetype: "milk_gable_carton", packageColorHex: "#1d4ed8", accentColorHex: "#f8fafc",
    dimensionsCm: { width: 7.5, height: 23, depth: 7.5 }, fixtureCode: "DRY-1", side: "front", shelfLevel: 1, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 8, sku: "DRY-OAT-008", name: "Barista Edition Oat Milk", brand: "Nordic Grain",
    categorySlug: "dairy-eggs", unitPrice: 4.29, discountPercent: 10,
    description: "Silky, micro-foamable Nordic oat drink crafted for espresso and cold cereals.",
    weightVolume: "1 Liter", ingredients: "Oat Base (Water, Whole Grain Oats 11%), Rapeseed Oil, Calcium Carbonate, Sea Salt, Vitamin B12.",
    inventoryQuantity: 54, archetype: "milk_gable_carton", packageColorHex: "#d4b483", accentColorHex: "#2c3e50",
    dimensionsCm: { width: 7.5, height: 23, depth: 7.5 }, fixtureCode: "DRY-1", side: "front", shelfLevel: 2, slotIndex: 1, facings: 6, depthCount: 4,
  },
  {
    id: 9, sku: "DRY-YOG-009", name: "Olympus Strained Greek Yogurt", brand: "Aegean Dairy",
    categorySlug: "dairy-eggs", unitPrice: 5.49, discountPercent: 0,
    description: "Authentic triple-strained 5% whole-milk Greek yogurt with live active cultures.",
    weightVolume: "500g Tub", ingredients: "Pasteurized Whole Milk, Cream, Live Active Yogurt Cultures (L. bulgaricus, S. thermophilus).",
    inventoryQuantity: 45, archetype: "yogurt_tub_lidded", packageColorHex: "#1e40af", accentColorHex: "#e0f2fe",
    dimensionsCm: { width: 11, height: 12, depth: 11 }, fixtureCode: "DRY-2", side: "front", shelfLevel: 1, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 10, sku: "DRY-BUT-010", name: "Normandy Cultured Sea-Salt Butter", brand: "Maison Beurre",
    categorySlug: "dairy-eggs", unitPrice: 4.79, discountPercent: 0,
    description: "Slow-churned 84% butterfat European cultured butter with crunchy Guérande sea salt crystals.",
    weightVolume: "250g Block", ingredients: "Cultured Pasteurized Cream (Milk), Guérande Sea Salt (1.8%).",
    inventoryQuantity: 50, archetype: "cheese_butter_block", packageColorHex: "#eab308", accentColorHex: "#1e3a8a",
    dimensionsCm: { width: 12, height: 5.5, depth: 7.5 }, fixtureCode: "DRY-2", side: "front", shelfLevel: 2, slotIndex: 1, facings: 6, depthCount: 4,
  },
  {
    id: 11, sku: "DRY-CHS-011", name: "18-Month Aged Farmhouse Cheddar", brand: "Somerset Reserve",
    categorySlug: "dairy-eggs", unitPrice: 6.99, discountPercent: 12,
    description: "Clothbound sharp farmhouse cheddar aged 18 months for nutty calcium crystals.",
    weightVolume: "250g Wedge", ingredients: "Pasteurized Cow's Milk, Salt, Vegetarian Rennet, Cheese Cultures.",
    inventoryQuantity: 36, archetype: "cheese_butter_block", packageColorHex: "#b45309", accentColorHex: "#fef3c7",
    dimensionsCm: { width: 13, height: 6, depth: 8 }, fixtureCode: "DRY-3", side: "front", shelfLevel: 1, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 12, sku: "DRY-EGG-012", name: "Pasture-Raised Organic Eggs", brand: "Cloverfield Farm",
    categorySlug: "dairy-eggs", unitPrice: 6.49, discountPercent: 0,
    description: "Deep-amber yolk Grade A large brown eggs from free-roaming organic pasture hens.",
    weightVolume: "12 Large Eggs", ingredients: "100% Certified Organic Pasture-Raised Grade A Brown Eggs.",
    inventoryQuantity: 40, archetype: "egg_carton_molded", packageColorHex: "#c2a887", accentColorHex: "#166534",
    dimensionsCm: { width: 22, height: 7.5, depth: 11 }, fixtureCode: "DRY-3", side: "front", shelfLevel: 2, slotIndex: 1, facings: 4, depthCount: 4,
  },

  // --- BEVERAGES (6 SKUs) ---
  {
    id: 13, sku: "BEV-OJC-013", name: "Cold-Pressed Valencia Orange Juice", brand: "Press & Bloom",
    categorySlug: "beverages", unitPrice: 5.99, discountPercent: 0,
    description: "Never-heated cold-pressed juice from sun-ripened Valencia oranges, bottled in glass.",
    weightVolume: "750ml Glass", ingredients: "100% Cold-Pressed Valencia Orange Juice.",
    inventoryQuantity: 44, archetype: "glass_bottle_tall", packageColorHex: "#f97316", accentColorHex: "#fff7ed",
    dimensionsCm: { width: 8, height: 25, depth: 8 }, fixtureCode: "FRZ-1", side: "front", shelfLevel: 1, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 14, sku: "BEV-YUZ-014", name: "Botanical Yuzu Sparkling Water", brand: "Kiri Botanics",
    categorySlug: "beverages", unitPrice: 2.29, discountPercent: 0,
    description: "Crisp mountain spring water infused with cold-extracted Japanese yuzu peel and zero sugar.",
    weightVolume: "330ml Can", ingredients: "Carbonated Spring Water, Natural Japanese Yuzu Extract, Citric Acid.",
    inventoryQuantity: 110, archetype: "beverage_can_sleek", packageColorHex: "#0f766e", accentColorHex: "#fde047",
    dimensionsCm: { width: 6.2, height: 15, depth: 6.2 }, fixtureCode: "FRZ-1", side: "front", shelfLevel: 2, slotIndex: 1, facings: 7, depthCount: 4,
  },
  {
    id: 15, sku: "BEV-GNG-015", name: "Small-Batch Fiery Ginger Beer", brand: "Copper Kettle",
    categorySlug: "beverages", unitPrice: 2.79, discountPercent: 15,
    description: "Botanically brewed fiery Peruvian ginger beer with organic cane sugar and lime zest.",
    weightVolume: "330ml Can", ingredients: "Sparkling Filtered Water, Organic Cane Sugar, Crushed Ginger Root (4.5%), Lime Juice.",
    inventoryQuantity: 76, archetype: "beverage_can_sleek", packageColorHex: "#9a3412", accentColorHex: "#fed7aa",
    dimensionsCm: { width: 6.2, height: 15, depth: 6.2 }, fixtureCode: "FRZ-1", side: "front", shelfLevel: 3, slotIndex: 2, facings: 7, depthCount: 4,
  },
  {
    id: 16, sku: "BEV-CLD-016", name: "Single-Origin Cold Brew Coffee", brand: "Velvet Roast",
    categorySlug: "beverages", unitPrice: 4.59, discountPercent: 0,
    description: "18-hour cold-steeped Colombian Arabica coffee with dark cocoa and caramel notes.",
    weightVolume: "500ml Bottle", ingredients: "Filtered Water, Organic Single-Origin Arabica Coffee Beans.",
    inventoryQuantity: 50, archetype: "glass_bottle_tall", packageColorHex: "#3b2314", accentColorHex: "#d97706",
    dimensionsCm: { width: 7.5, height: 22, depth: 7.5 }, fixtureCode: "GON-4", side: "left", shelfLevel: 2, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 17, sku: "BEV-KMB-017", name: "Ruby Pomegranate Kombucha", brand: "Flora Ferments",
    categorySlug: "beverages", unitPrice: 3.99, discountPercent: 0,
    description: "Raw effervescent probiotic green-tea kombucha fermented with organic ruby pomegranate.",
    weightVolume: "350ml Bottle", ingredients: "Raw Kombucha (Filtered Water, Organic Green Tea, Cane Sugar, Live Cultures), Pomegranate Juice.",
    inventoryQuantity: 48, archetype: "glass_bottle_tall", packageColorHex: "#9f1239", accentColorHex: "#fecdd3",
    dimensionsCm: { width: 7, height: 21, depth: 7 }, fixtureCode: "GON-4", side: "left", shelfLevel: 1, slotIndex: 1, facings: 6, depthCount: 4,
  },
  {
    id: 18, sku: "BEV-MIN-018", name: "Alpine Glacier Mineral Water", brand: "Mont Blanc Source",
    categorySlug: "beverages", unitPrice: 2.99, discountPercent: 0,
    description: "Naturally alkaline still mineral water filtered through alpine granite strata.",
    weightVolume: "1 Liter Glass", ingredients: "100% Natural Alpine Mineral Water (Calcium 72mg/L, Magnesium 24mg/L).",
    inventoryQuantity: 92, archetype: "glass_bottle_tall", packageColorHex: "#0369a1", accentColorHex: "#e0f2fe",
    dimensionsCm: { width: 8.2, height: 26, depth: 8.2 }, fixtureCode: "GON-4", side: "left", shelfLevel: 0, slotIndex: 2, facings: 6, depthCount: 4,
  },

  // --- PANTRY & PASTA (6 SKUs) ---
  {
    id: 19, sku: "PNT-PAS-019", name: "Bronze-Die Fusilli Bucati", brand: "Pastificio Bellini",
    categorySlug: "pantry-pasta", unitPrice: 3.49, discountPercent: 0,
    description: "Slow-dried Italian durum semolina pasta extruded through bronze dies to cling to sauces.",
    weightVolume: "500g Box", ingredients: "100% Italian Durum Wheat Semolina, Mountain Spring Water.",
    inventoryQuantity: 74, archetype: "cereal_box_beveled", packageColorHex: "#1d3557", accentColorHex: "#f4d35e",
    dimensionsCm: { width: 16, height: 23, depth: 6.5 }, fixtureCode: "GON-1", side: "right", shelfLevel: 1, slotIndex: 0, facings: 5, depthCount: 4,
  },
  {
    id: 20, sku: "PNT-SAU-020", name: "San Marzano Tomato & Basil Sauce", brand: "Nonna Rosa",
    categorySlug: "pantry-pasta", unitPrice: 5.79, discountPercent: 10,
    description: "Simmered DOP San Marzano plum tomatoes with extra virgin olive oil and sweet Ligurian basil.",
    weightVolume: "680g Jar", ingredients: "San Marzano DOP Tomatoes (86%), Extra Virgin Olive Oil, Sweet Basil, Onion, Garlic, Sea Salt.",
    inventoryQuantity: 58, archetype: "jar_glass_lidded", packageColorHex: "#b91c1c", accentColorHex: "#fef08a",
    dimensionsCm: { width: 9, height: 17, depth: 9 }, fixtureCode: "GON-1", side: "right", shelfLevel: 2, slotIndex: 1, facings: 6, depthCount: 4,
  },
  {
    id: 21, sku: "PNT-OIL-021", name: "Tuscan First-Press Extra Virgin Olive Oil", brand: "Tenuta Ulivo",
    categorySlug: "pantry-pasta", unitPrice: 14.99, discountPercent: 15,
    description: "Early-harvest estate-bottled cold-extracted Tuscan olive oil with peppery artichoke finish.",
    weightVolume: "750ml Dark Glass", ingredients: "100% Cold-Extracted First-Press Italian Extra Virgin Olive Oil.",
    inventoryQuantity: 32, archetype: "glass_bottle_tall", packageColorHex: "#3f6212", accentColorHex: "#fde68a",
    dimensionsCm: { width: 8, height: 27, depth: 8 }, fixtureCode: "GON-1", side: "right", shelfLevel: 3, slotIndex: 2, facings: 5, depthCount: 4,
  },
  {
    id: 22, sku: "PNT-HNY-022", name: "Raw Highland Wildflower Honey", brand: "Apiary Gold",
    categorySlug: "pantry-pasta", unitPrice: 8.99, discountPercent: 0,
    description: "Unfiltered, unheated raw polyfloral honey with delicate heather and clover notes.",
    weightVolume: "450g Jar", ingredients: "100% Raw Unfiltered Wildflower Honey.",
    inventoryQuantity: 41, archetype: "jar_glass_lidded", packageColorHex: "#d97706", accentColorHex: "#fef9c3",
    dimensionsCm: { width: 8.8, height: 14, depth: 8.8 }, fixtureCode: "GON-2", side: "left", shelfLevel: 2, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 23, sku: "PNT-ALM-023", name: "Stone-Ground Creamy Almond Butter", brand: "Harvest Mill",
    categorySlug: "pantry-pasta", unitPrice: 9.49, discountPercent: 0,
    description: "Dry-roasted California almonds stone-ground into silky unsweetened nut butter.",
    weightVolume: "340g Jar", ingredients: "Dry-Roasted Organic Almonds (99.4%), Fine Sea Salt (0.6%).",
    inventoryQuantity: 35, archetype: "jar_glass_lidded", packageColorHex: "#92400e", accentColorHex: "#fde68a",
    dimensionsCm: { width: 8.5, height: 13.5, depth: 8.5 }, fixtureCode: "GON-2", side: "left", shelfLevel: 1, slotIndex: 1, facings: 6, depthCount: 4,
  },
  {
    id: 24, sku: "PNT-RIC-024", name: "Aged Carnaroli Risotto Rice", brand: "Riso Piemonte",
    categorySlug: "pantry-pasta", unitPrice: 6.29, discountPercent: 0,
    description: "Superfino aged Carnaroli rice delivering creamy risotto with firm al dente core.",
    weightVolume: "1.0 kg Box", ingredients: "100% Aged Italian Carnaroli Rice.",
    inventoryQuantity: 49, archetype: "cereal_box_beveled", packageColorHex: "#78350f", accentColorHex: "#fef3c7",
    dimensionsCm: { width: 15, height: 22, depth: 7 }, fixtureCode: "GON-2", side: "left", shelfLevel: 0, slotIndex: 2, facings: 5, depthCount: 4,
  },

  // --- BREAKFAST & BAKERY (6 SKUs) ---
  {
    id: 25, sku: "BRK-GRN-025", name: "Maple Pecan Ancient-Grain Granola", brand: "Morning Hearth",
    categorySlug: "breakfast-bakery", unitPrice: 6.49, discountPercent: 10,
    description: "Slow-baked whole rolled oats clustered with pure Vermont maple syrup and toasted pecans.",
    weightVolume: "450g Pouch", ingredients: "Organic Rolled Oats, Pure Maple Syrup, Roasted Pecans, Pumpkin Seeds, Coconut Oil, Cinnamon, Sea Salt.",
    inventoryQuantity: 56, archetype: "standup_pouch", packageColorHex: "#b45309", accentColorHex: "#fef3c7",
    dimensionsCm: { width: 16, height: 24, depth: 8 }, fixtureCode: "GON-2", side: "right", shelfLevel: 2, slotIndex: 0, facings: 5, depthCount: 4,
  },
  {
    id: 26, sku: "BRK-COF-026", name: "Ethiopian Yirgacheffe Whole Bean Coffee", brand: "Velvet Roast",
    categorySlug: "breakfast-bakery", unitPrice: 13.99, discountPercent: 0,
    description: "Light-medium single-origin roast highlighting jasmine blossom, bergamot, and white peach.",
    weightVolume: "340g Valve Pouch", ingredients: "100% Washed Single-Origin Ethiopian Arabica Coffee Beans.",
    inventoryQuantity: 38, archetype: "standup_pouch", packageColorHex: "#1c1917", accentColorHex: "#d97706",
    dimensionsCm: { width: 14, height: 23, depth: 8 }, fixtureCode: "GON-2", side: "right", shelfLevel: 3, slotIndex: 1, facings: 5, depthCount: 4,
  },
  {
    id: 27, sku: "BRK-CER-027", name: "Honey Oat & Almond Crunch Cereal", brand: "Golden Fields",
    categorySlug: "breakfast-bakery", unitPrice: 5.29, discountPercent: 0,
    description: "Lightly toasted whole-grain oat flakes paired with sliced almonds and wildflower honey.",
    weightVolume: "420g Box", ingredients: "Whole Grain Oats, Whole Wheat Flour, Wildflower Honey, Sliced Almonds, Barley Malt, Sea Salt.",
    inventoryQuantity: 62, archetype: "cereal_box_beveled", packageColorHex: "#ca8a04", accentColorHex: "#ffffff",
    dimensionsCm: { width: 18, height: 26, depth: 6.5 }, fixtureCode: "GON-2", side: "right", shelfLevel: 1, slotIndex: 2, facings: 5, depthCount: 4,
  },
  {
    id: 28, sku: "BRK-TEA-028", name: "Uji Ceremonial Matcha Green Tea", brand: "Kyoto Leaf",
    categorySlug: "breakfast-bakery", unitPrice: 11.49, discountPercent: 0,
    description: "Shade-grown first-harvest Uji tencha stone-milled into vivid emerald ceremonial matcha.",
    weightVolume: "100g Box", ingredients: "100% First-Harvest Organic Uji Japanese Green Tea (Matcha).",
    inventoryQuantity: 28, archetype: "cereal_box_beveled", packageColorHex: "#15803d", accentColorHex: "#dcfce7",
    dimensionsCm: { width: 12, height: 18, depth: 6 }, fixtureCode: "GON-3", side: "left", shelfLevel: 3, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 29, sku: "BRK-BRD-029", name: "Artisan Country Sourdough & Brioche Loaf", brand: "Boulangerie Nord",
    categorySlug: "breakfast-bakery", unitPrice: 4.89, discountPercent: 0,
    description: "24-hour fermented golden-crust bakery loaf sliced thick for breakfast toast.",
    weightVolume: "500g Loaf", ingredients: "Stone-Ground Organic Wheat Flour, Water, Cultured Butter, Free-Range Eggs, Sea Salt, Natural Levain.",
    inventoryQuantity: 25, archetype: "bakery_loaf", packageColorHex: "#92400e", accentColorHex: "#fef3c7",
    dimensionsCm: { width: 22, height: 12, depth: 12 }, fixtureCode: "GON-3", side: "left", shelfLevel: 1, slotIndex: 1, facings: 4, depthCount: 3,
  },
  {
    id: 30, sku: "BRK-HAZ-030", name: "Piedmont Hazelnut Dark Cacao Spread", brand: "Nocciola D'Oro",
    categorySlug: "breakfast-bakery", unitPrice: 7.49, discountPercent: 10,
    description: "Palm-oil-free silky spread made with 45% roasted Piedmont hazelnuts and single-origin cacao.",
    weightVolume: "360g Jar", ingredients: "Roasted Piedmont Hazelnuts (45%), Organic Cane Sugar, Fairtrade Cacao Powder (14%), Cocoa Butter, Vanilla.",
    inventoryQuantity: 43, archetype: "jar_glass_lidded", packageColorHex: "#451a03", accentColorHex: "#fbbf24",
    dimensionsCm: { width: 8.5, height: 13.5, depth: 8.5 }, fixtureCode: "GON-3", side: "left", shelfLevel: 2, slotIndex: 2, facings: 6, depthCount: 4,
  },

  // --- SNACKS & FROZEN (6 SKUs) ---
  {
    id: 31, sku: "SNK-CHP-031", name: "Sea Salt & Cracked Pepper Kettle Chips", brand: "Coastline Crunch",
    categorySlug: "snacks-frozen", unitPrice: 3.99, discountPercent: 0,
    description: "Thick-cut skin-on heritage potatoes batch-cooked in high-oleic sunflower oil.",
    weightVolume: "180g Pouch", ingredients: "Heritage Potatoes, High-Oleic Sunflower Oil, Cornish Sea Salt, Cracked Tellicherry Black Pepper.",
    inventoryQuantity: 68, archetype: "standup_pouch", packageColorHex: "#0f172a", accentColorHex: "#38bdf8",
    dimensionsCm: { width: 18, height: 26, depth: 8 }, fixtureCode: "GON-3", side: "right", shelfLevel: 2, slotIndex: 0, facings: 5, depthCount: 4,
  },
  {
    id: 32, sku: "SNK-CHC-032", name: "72% Ecuadorian Dark Chocolate Bar", brand: "Cacao Atelier",
    categorySlug: "snacks-frozen", unitPrice: 4.49, discountPercent: 20,
    description: "Bean-to-bar single-estate Arriba Nacional dark chocolate with floral roasted cacao notes.",
    weightVolume: "100g Bar", ingredients: "Organic Ecuadorian Cacao Mass, Organic Cane Sugar, Cocoa Butter (Minimum 72% Cacao Solids).",
    inventoryQuantity: 72, archetype: "cheese_butter_block", packageColorHex: "#31102f", accentColorHex: "#f59e0b",
    dimensionsCm: { width: 15, height: 8, depth: 2.2 }, fixtureCode: "GON-3", side: "right", shelfLevel: 3, slotIndex: 1, facings: 6, depthCount: 4,
  },
  {
    id: 33, sku: "SNK-CRK-033", name: "Rosemary & Olive Oil Chickpea Crackers", brand: "Terra Crisp",
    categorySlug: "snacks-frozen", unitPrice: 4.29, discountPercent: 0,
    description: "Oven-baked high-protein chickpea and sesame flatbread crackers infused with garden rosemary.",
    weightVolume: "200g Box", ingredients: "Chickpea Flour, Extra Virgin Olive Oil, White Sesame Seeds, Fresh Rosemary, Flaky Sea Salt.",
    inventoryQuantity: 54, archetype: "cereal_box_beveled", packageColorHex: "#065f46", accentColorHex: "#fde68a",
    dimensionsCm: { width: 15, height: 20, depth: 6 }, fixtureCode: "GON-3", side: "right", shelfLevel: 1, slotIndex: 2, facings: 5, depthCount: 4,
  },
  {
    id: 34, sku: "SNK-ALM-034", name: "Salted Caramel Roasted Almond Clusters", brand: "Orchard Confection",
    categorySlug: "snacks-frozen", unitPrice: 5.99, discountPercent: 0,
    description: "Crunchy roasted whole almonds tumbled in slow-caramelized brown butter and flaky salt.",
    weightVolume: "220g Pouch", ingredients: "Roasted Almonds (65%), Cane Sugar, Cultured Butter, Heavy Cream, Maldon Sea Salt.",
    inventoryQuantity: 3, archetype: "standup_pouch", packageColorHex: "#7c2d12", accentColorHex: "#fcd34d",
    dimensionsCm: { width: 15, height: 22, depth: 7 }, fixtureCode: "GON-4", side: "left", shelfLevel: 3, slotIndex: 0, facings: 5, depthCount: 4,
  },
  {
    id: 35, sku: "FRZ-GEL-035", name: "Madagascar Vanilla Bean Gelato", brand: "Gelateria Milano",
    categorySlug: "snacks-frozen", unitPrice: 7.99, discountPercent: 10,
    description: "Slow-churned dense Italian gelato infused with whole Bourbon Madagascar vanilla pods.",
    weightVolume: "473ml Pint", ingredients: "Whole Milk, Heavy Cream, Cane Sugar, Skim Milk Powder, Madagascar Vanilla Bean Pods, Egg Yolk.",
    inventoryQuantity: 34, archetype: "yogurt_tub_lidded", packageColorHex: "#4c1d95", accentColorHex: "#fef3c7",
    dimensionsCm: { width: 10, height: 12.5, depth: 10 }, fixtureCode: "FRZ-2", side: "front", shelfLevel: 2, slotIndex: 0, facings: 6, depthCount: 4,
  },
  {
    id: 36, sku: "FRZ-PIZ-036", name: "Truffle Margherita Wood-Fired Pizza", brand: "Forno Napoli",
    categorySlug: "snacks-frozen", unitPrice: 9.99, discountPercent: 0,
    description: "Hand-stretched sourdough pizza crust baked in a stone oven with fior di latte and black truffle oil.",
    weightVolume: "420g Box", ingredients: "00 Wheat Flour, San Marzano Tomatoes, Fior di Latte Mozzarella, Extra Virgin Olive Oil, Black Truffle Aroma, Basil.",
    inventoryQuantity: 29, archetype: "cereal_box_beveled", packageColorHex: "#1e293b", accentColorHex: "#ef4444",
    dimensionsCm: { width: 25, height: 25, depth: 4.2 }, fixtureCode: "FRZ-2", side: "front", shelfLevel: 1, slotIndex: 1, facings: 4, depthCount: 4,
  },
];

const CATEGORY_MAP = new Map(SEED_CATEGORIES.map((c) => [c.slug, c]));

export const SEED_PRODUCTS: Product[] = RAW_PRODUCTS.map((r) => {
  const cat = CATEGORY_MAP.get(r.categorySlug)!;
  const effCents = computeEffectiveUnitPriceCents(r.unitPrice, r.discountPercent);
  return {
    id: r.id,
    sku: r.sku,
    name: r.name,
    brand: r.brand,
    categorySlug: r.categorySlug,
    categoryName: cat.name,
    unitPrice: r.unitPrice,
    discountPercent: r.discountPercent,
    effectivePrice: fromCents(effCents),
    description: r.description,
    weightVolume: r.weightVolume,
    ingredients: r.ingredients,
    available: r.inventoryQuantity > 0,
    inventoryQuantity: r.inventoryQuantity,
    imageUrl: `/assets/textures/products/${r.sku}.png`,
    modelUrl: `/assets/models/products/${r.archetype}.glb`,
    textureUrl: `/assets/textures/products/${r.sku}.png`,
    archetype: r.archetype,
    packageColorHex: r.packageColorHex,
    accentColorHex: r.accentColorHex,
    dimensionsCm: r.dimensionsCm,
    aisleLabel: cat.aisleLabel,
    fixtureCode: r.fixtureCode,
    shelfLevel: r.shelfLevel,
  };
});

export const SEED_SHELF_PLACEMENTS: ShelfPlacement[] = RAW_PRODUCTS.map((r) => ({
  id: r.id,
  sku: r.sku,
  fixtureCode: r.fixtureCode,
  side: r.side,
  shelfLevel: r.shelfLevel,
  slotIndex: r.slotIndex,
  facings: r.facings,
  depthCount: r.depthCount,
}));
