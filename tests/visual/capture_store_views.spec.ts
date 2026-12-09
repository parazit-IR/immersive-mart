import { expect, test } from "@playwright/test";
import fs from "fs";
import path from "path";

const SHOTS_DIR = path.resolve(process.cwd(), "docs/screenshots");

async function waitForSceneReady(page: import("@playwright/test").Page) {
  await page.waitForSelector('[data-testid="supermarket-3d-viewport"] canvas');
  await page.waitForFunction(() => (window.__IMMERSIVEMART_DEBUG__?.getInstancesCount() ?? 0) > 650);
  await page.waitForTimeout(800);
}

async function moveAndSnap(
  page: import("@playwright/test").Page,
  filename: string,
  pos: [number, number, number],
  yaw: number,
  pitch: number
) {
  await page.evaluate(
    ({ p, y, pi }) => window.__IMMERSIVEMART_DEBUG__!.teleport(p, y, pi),
    { p: pos, y: yaw, pi: pitch }
  );
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SHOTS_DIR, filename), fullPage: false });
}

test.describe("Phase 7 Visual QA Screenshot Suite", () => {
  test("Capture all 8 required cinematic 3D store viewpoints at High quality", async ({ page }) => {
    test.setTimeout(240_000);
    fs.mkdirSync(SHOTS_DIR, { recursive: true });
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.goto("/", { waitUntil: "networkidle" });
    await waitForSceneReady(page);
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.setQuality("high"));
    await page.waitForTimeout(400);

    // 1. Store Entrance
    await moveAndSnap(page, "01-store-entrance.png", [0, 1.68, 12.6], 0, -0.05);

    // 2. Main Shopping Aisle
    await moveAndSnap(page, "02-main-shopping-aisle.png", [0.0, 1.68, 4.6], 0, -0.06);

    // 3. Dairy & Chilled Section
    await moveAndSnap(page, "03-dairy-section.png", [0.0, 1.68, -9.6], 0, -0.08);

    // 4. Beverage & Glass-Door Cooler Section
    await moveAndSnap(page, "04-beverage-section.png", [8.8, 1.68, -2.0], -Math.PI / 2, -0.06);

    // 5. Fresh Fruit & Vegetable Produce Plaza
    await moveAndSnap(page, "05-fruit-vegetable-section.png", [-7.5, 1.68, 11.4], 0.02, -0.18);

    // 6. Product Close-Up with Single-Instance Hover Highlight & Tooltip
    await page.evaluate(() => {
      window.__IMMERSIVEMART_DEBUG__!.teleport([-3.8, 1.68, -2.0], Math.PI / 2, -0.14);
      window.__IMMERSIVEMART_DEBUG__!.hoverSku("PNT-SAU-020");
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS_DIR, "06-product-closeup.png") });
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.hoverSku(null));

    // 7. Filled Physical 3D Shopping Cart
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.teleport([0.0, 1.68, 3.6], 0, -0.52));
    await page.waitForTimeout(300);
    for (const sku of [
      "DRY-MLK-007",
      "PRD-APL-001",
      "PNT-PAS-019",
      "BEV-OJC-013",
      "BRK-CER-027",
      "PNT-SAU-020",
    ]) {
      const ok = await page.evaluate((s) => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku(s), sku);
      expect(ok).toBe(true);
      await page.waitForTimeout(140);
    }
    await page.waitForTimeout(900);
    await expect(page.getByTestId("cart-badge-count")).toHaveText("6");
    await page.screenshot({ path: path.join(SHOTS_DIR, "07-filled-shopping-cart.png") });

    // 8. Checkout Area
    await moveAndSnap(page, "08-checkout-area.png", [2.0, 1.68, 12.0], -0.78, -0.1);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("Capture interactive 3D Product Detail Drawer, Checkout Confirmation & Admin Portal", async ({ page }) => {
    test.setTimeout(180_000);
    fs.mkdirSync(SHOTS_DIR, { recursive: true });
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.goto("/", { waitUntil: "networkidle" });
    await waitForSceneReady(page);
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.setQuality("medium"));
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.teleport([-3.8, 1.68, -2.0], Math.PI / 2, -0.12));
    await page.waitForTimeout(500);

    // 9. Single-Click Product Detail Drawer with live 360° 3D Product Preview
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.singleClickSku("PNT-OIL-021"));
    await expect(page.getByTestId("product-detail-drawer")).toBeVisible();
    await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(SHOTS_DIR, "09-product-detail-drawer.png") });
    await page.getByTestId("detail-add-to-cart-btn").click();
    await expect(page.getByTestId("product-detail-drawer")).toBeHidden();
    await expect(page.getByTestId("cart-badge-count")).toHaveText("1");

    // Add 2 more items for realistic checkout receipt
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku("DRY-MLK-007"));
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku("PRD-APL-001"));
    await expect(page.getByTestId("cart-badge-count")).toHaveText("3");

    // 10. Checkout & Simulated Order Confirmation Screenshot
    await page.getByTestId("open-cart-btn").click();
    await expect(page.getByTestId("cart-drawer")).toBeVisible();
    await page.getByTestId("proceed-checkout-btn").click();
    await expect(page.getByTestId("checkout-modal")).toBeVisible();
    await page.getByTestId("confirm-purchase-btn").click();
    await expect(page.getByTestId("order-confirmation-modal")).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS_DIR, "10-order-confirmation.png") });

    // 11. Admin Portal Screenshot
    await page.goto("/admin", { waitUntil: "networkidle" });
    await page.getByTestId("admin-username").fill(process.env.IMMERSIVEMART_ADMIN_USERNAME || "storeadmin");
    await page.getByTestId("admin-password").fill(process.env.IMMERSIVEMART_ADMIN_PASSWORD || "VerdantAdmin!2026");
    await page.getByTestId("admin-login-btn").click();
    await expect(page.getByTestId("admin-dashboard")).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS_DIR, "11-admin-dashboard.png") });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
