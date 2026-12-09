import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("ImmersiveMart Full End-to-End Customer & Admin Acceptance Journeys", () => {
  test("Complete shopping, navigation, collision, 3D cart sync, reload persistence, search, stock limit, checkout, admin & accessibility", async ({ page }) => {
    test.setTimeout(180_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1 & 2. Application starts & customer enters 3D supermarket
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="supermarket-3d-viewport"] canvas');
    await page.waitForFunction(() => (window.__IMMERSIVEMART_DEBUG__?.getInstancesCount() ?? 0) > 650);
    // Use low quality during interactive E2E assertions so headless SwiftShader runs smoothly at high FPS
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.setQuality("low"));
    await page.waitForTimeout(300);

    const storeCounts = await page.evaluate(() => ({
      products: window.__IMMERSIVEMART_DEBUG__!.getProductsCount(),
      instances: window.__IMMERSIVEMART_DEBUG__!.getInstancesCount(),
    }));
    expect(storeCounts.products).toBeGreaterThanOrEqual(36);
    expect(storeCounts.instances).toBeGreaterThanOrEqual(650);

    // Accessibility check on storefront HUD & controls
    const axeStore = await new AxeBuilder({ page })
      .exclude("canvas")
      .disableRules(["color-contrast"])
      .analyze();
    const criticalViolations = axeStore.violations.filter((v) => v.impact === "critical");
    expect(criticalViolations).toEqual([]);

    // 3. Customer walks through shopping aisles via keyboard WASD
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.teleport([0, 1.68, 4.0], 0, -0.05));
    await page.waitForTimeout(300);
    const startPos = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.getPosition().pos);
    await page.keyboard.down("KeyW");
    await page.waitForFunction(
      (startZ) => window.__IMMERSIVEMART_DEBUG__!.getPosition().pos[2] < startZ - 0.4,
      startPos[2],
      { timeout: 15_000 }
    );
    await page.keyboard.up("KeyW");
    const walkedPos = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.getPosition().pos);
    expect(walkedPos[2]).toBeLessThan(startPos[2] - 0.35);

    // 4. Collision detection prevents walking through solid gondola/wall obstacles
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.teleport([-3.4, 1.68, -2.0], -Math.PI / 2, 0));
    await page.waitForTimeout(300);
    await page.keyboard.down("KeyW"); // Walk directly toward Gondola 2 (X = -2.0)
    await page.waitForTimeout(1400);
    await page.keyboard.up("KeyW");
    await page.waitForTimeout(250);
    const blockedPos = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.getPosition().pos);
    expect(blockedPos[0]).toBeLessThan(-2.55); // Stopped cleanly before Gondola 2!

    // 5. Individual product hover displays per-instance tooltip
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.hoverSku("DRY-MLK-007"));
    await expect(page.getByTestId("hover-product-tooltip")).toBeVisible();
    await expect(page.getByTestId("hover-product-tooltip")).toContainText("Alpine Meadow Whole Milk");
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.hoverSku(null));

    // 6. Single-click opens Product Detail Drawer with ingredients, price & 3D inspection
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.singleClickSku("PNT-OIL-021"));
    await expect(page.getByTestId("product-detail-drawer")).toBeVisible();
    await expect(page.getByTestId("detail-product-name")).toContainText("Tuscan First-Press Extra Virgin Olive Oil");
    await page.getByTestId("close-detail-btn").click();
    await expect(page.getByTestId("product-detail-drawer")).toBeHidden();

    // 7, 8, 9, 10. Double-click adds exact quantity 1, fires 3D transfer, syncs physical cart
    const added1 = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku("DRY-MLK-007"));
    expect(added1).toBe(true);
    const transfersDuringFlight = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.getActiveTransfersCount());
    expect(transfersDuringFlight).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId("cart-badge-count")).toHaveText("1");
    await expect(page.getByTestId("product-detail-drawer")).toBeHidden();

    const added2 = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku("PRD-APL-001"));
    expect(added2).toBe(true);
    await expect(page.getByTestId("cart-badge-count")).toHaveText("2");

    // Wait for 3D Bezier flight to settle into physical trolley
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.getActiveTransfersCount())).toBe(0);

    // 11, 12, 13. Quantities can be changed, items removed, and totals stay accurate
    await page.getByTestId("open-cart-btn").click();
    await expect(page.getByTestId("cart-drawer")).toBeVisible();

    // Increment milk quantity from 1 -> 2
    const milkLine = page.getByTestId("cart-line-DRY-MLK-007");
    await milkLine.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByTestId("cart-badge-count")).toHaveText("3");
    await expect(page.getByTestId("line-total-DRY-MLK-007")).toHaveText("$7.78");

    // Remove apples
    await page.getByTestId("remove-item-PRD-APL-001").click();
    await expect(page.getByTestId("cart-badge-count")).toHaveText("2");
    await expect(page.getByTestId("cart-drawer-total")).toHaveText("$7.78");
    await page.getByTestId("close-cart-btn").click();

    // 14. Cart state persists across full browser page reload (PostgreSQL-backed session cart!)
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => (window.__IMMERSIVEMART_DEBUG__?.getInstancesCount() ?? 0) > 650);
    await expect(page.getByTestId("cart-badge-count")).toHaveText("2");
    await expect(page.getByTestId("cart-hud-total")).toHaveText("$7.78");

    // 15. Product search, category filters & 3D store locator work
    await page.getByTestId("open-search-btn").click();
    await expect(page.getByTestId("catalog-search-drawer")).toBeVisible();
    await page.getByTestId("cat-filter-beverages").click();
    await expect(page.getByTestId("catalog-card-BEV-OJC-013")).toBeVisible();
    await page.getByTestId("catalog-search-input").fill("Yuzu");
    await expect(page.getByTestId("catalog-card-BEV-YUZ-014")).toBeVisible();
    await page.getByTestId("locate-btn-BEV-YUZ-014").click();
    await expect(page.getByTestId("catalog-search-drawer")).toBeHidden();

    // 16. Inventory validation prevents exceeding available stock (SNK-ALM-034 starts with 3 in stock)
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku("SNK-ALM-034"));
      await page.waitForTimeout(120);
    }
    const exceeded = await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.doubleClickSku("SNK-ALM-034"));
    expect(exceeded).toBe(false);

    // 17 & 18. Checkout with simulated payment generates persisted order confirmation
    await page.getByTestId("open-cart-btn").click();
    await page.getByTestId("proceed-checkout-btn").click();
    await expect(page.getByTestId("checkout-modal")).toBeVisible();
    await page.getByTestId("confirm-purchase-btn").click();
    await expect(page.getByTestId("order-confirmation-modal")).toBeVisible({ timeout: 15_000 });
    const orderRef = (await page.getByTestId("order-reference-code").innerText()).trim();
    expect(orderRef).toMatch(/^IM-\d{4}-[A-F0-9]{6,12}$/);
    await page.getByTestId("continue-shopping-btn").click();
    await expect(page.getByTestId("cart-badge-count")).toHaveText("0");

    // 19 & 20. Administration interface RBAC, persisted orders, price & inventory updates
    await page.goto("/admin", { waitUntil: "networkidle" });
    // Reject wrong credentials
    await page.getByTestId("admin-username").fill("wrong");
    await page.getByTestId("admin-password").fill("wrong");
    await page.getByTestId("admin-login-btn").click();
    await expect(page.getByTestId("admin-auth-error")).toBeVisible();

    // Valid admin sign-in
    await page.getByTestId("admin-username").fill(process.env.IMMERSIVEMART_ADMIN_USERNAME || "storeadmin");
    await page.getByTestId("admin-password").fill(process.env.IMMERSIVEMART_ADMIN_PASSWORD || "VerdantAdmin!2026");
    await page.getByTestId("admin-login-btn").click();
    await expect(page.getByTestId("admin-dashboard")).toBeVisible({ timeout: 15_000 });

    // Verify persisted order appears in Admin Orders tab
    await page.getByTestId("admin-tab-orders").click();
    await expect(page.getByTestId(`admin-order-${orderRef}`)).toBeVisible();

    // Restock SNK-ALM-034 to 15 units in Inventory tab
    await page.getByTestId("admin-tab-inventory").click();
    await page.getByTestId("admin-stock-SNK-ALM-034").fill("15");
    await page.getByTestId("admin-save-stock-SNK-ALM-034").click();
    await expect(page.getByTestId("admin-status-banner")).toContainText("SNK-ALM-034");

    // Verify zero uncaught page or fatal console errors (ignore intentional 401 from wrong-password login check)
    expect(pageErrors).toEqual([]);
    const unexpectedConsoleErrors = consoleErrors.filter((c) => !c.includes("401"));
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
