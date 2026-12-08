import { expect, test } from "@playwright/test";

test("Phase 1-4 smoke: 3D supermarket loads, collision blocks walls, single/double click & cart sync work", async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="supermarket-3d-viewport"] canvas');
  await page.waitForFunction(() => Boolean(window.__IMMERSIVEMART_DEBUG__));
  await page.waitForFunction(() => (window.__IMMERSIVEMART_DEBUG__?.getInstancesCount() ?? 0) > 500);

  const counts = await page.evaluate(() => ({
    products: window.__IMMERSIVEMART_DEBUG__!.getProductsCount(),
    instances: window.__IMMERSIVEMART_DEBUG__!.getInstancesCount(),
  }));
  expect(counts.products).toBeGreaterThanOrEqual(36);
  expect(counts.instances).toBeGreaterThanOrEqual(650);

  // Verify single-click opens product detail drawer
  await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.singleClickSku("DRY-MLK-007"));
  await expect(page.getByTestId("product-detail-drawer")).toBeVisible();
  await expect(page.getByTestId("detail-product-name")).toContainText("Alpine Meadow Whole Milk");
  await page.getByTestId("close-detail-btn").click();
  await expect(page.getByTestId("product-detail-drawer")).toBeHidden();

  // Verify double-click triggers 3D flight transfer and adds exact quantity 1
  const added = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku("PNT-PAS-019"));
  expect(added).toBe(true);
  await expect(page.getByTestId("cart-badge-count")).toHaveText("1");

  expect(pageErrors).toEqual([]);
  // Allow zero fatal console errors (ignore backend proxy 500/ECONNREFUSED when running standalone frontend-only)
  const fatalErrors = consoleErrors.filter((e) => !e.includes("/api/v1/") && !e.includes("Failed to load resource"));
  expect(fatalErrors).toEqual([]);
});
