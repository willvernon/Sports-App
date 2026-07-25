import { test, expect } from "@playwright/test";

test.describe("Game Details", () => {
  test("should display game cards on scores page", async ({ page }) => {
    await page.goto("/scores");

    // Wait for page to load
    await page.waitForLoadState("networkidle");

    // Check if game cards are present
    const gameCards = page.locator(".game-card");
    const count = await gameCards.count();

    console.log(`Found ${count} game cards`);

    if (count === 0) {
      // Take screenshot if no game cards found
      await page.screenshot({
        path: "tests/screenshots/no-game-cards.png",
        fullPage: true,
      });
      console.log("No game cards found - screenshot saved");
    }

    // Verify at least one game card exists (or show helpful message)
    expect(count).toBeGreaterThan(0);
  });

  test("should open game details when clicking a game card", async ({
    page,
  }) => {
    await page.goto("/scores");

    // Wait for game cards to load
    await page.waitForSelector(".game-card", { timeout: 10000 });

    // Take screenshot before clicking
    await page.screenshot({
      path: "tests/screenshots/before-click.png",
      fullPage: true,
    });

    // Click the first game card
    const firstGameCard = page.locator(".game-card").first();
    await firstGameCard.click();

    // Wait for dialog to open
    await page.waitForTimeout(500);

    // Take screenshot after clicking
    await page.screenshot({
      path: "tests/screenshots/after-click.png",
      fullPage: true,
    });

    // Check if dialog opened (looking for Dialog content)
    const dialog = page.locator('[role="dialog"]');
    const isDialogVisible = await dialog.isVisible();

    console.log(`Dialog visible: ${isDialogVisible}`);

    if (isDialogVisible) {
      // Check dialog content
      const dialogTitle = await page
        .locator('[role="dialog"] h2')
        .textContent();
      console.log(`Dialog title: ${dialogTitle}`);

      // Check if tabs are present
      const overviewTab = page.locator('[role="tab"][value="overview"]');
      const statsTab = page.locator('[role="tab"][value="stats"]');
      const marketsTab = page.locator('[role="tab"][value="markets"]');

      console.log(`Overview tab visible: ${await overviewTab.isVisible()}`);
      console.log(`Stats tab visible: ${await statsTab.isVisible()}`);
      console.log(`Markets tab visible: ${await marketsTab.isVisible()}`);

      // Take screenshot of dialog
      await page.screenshot({
        path: "tests/screenshots/dialog-open.png",
        fullPage: true,
      });
    }

    expect(isDialogVisible).toBe(true);
  });

  test("should display game detail content", async ({ page }) => {
    await page.goto("/scores");

    // Wait for and click first game card
    await page.waitForSelector(".game-card", { timeout: 10000 });
    await page.locator(".game-card").first().click();

    // Wait for dialog
    await page.waitForSelector('[role="dialog"]', { timeout: 5000 });

    // Check for game detail header content
    const dialog = page.locator('[role="dialog"]');

    // Log all text content in dialog for debugging
    const dialogText = await dialog.textContent();
    console.log("Dialog content:", dialogText);

    // Check for specific elements
    const hasTeamNames = /[A-Z]{2,4}/.test(dialogText || "");
    console.log(`Has team abbreviations: ${hasTeamNames}`);

    // Take detailed screenshot
    await page.screenshot({
      path: "tests/screenshots/dialog-content.png",
      fullPage: true,
    });

    // Check if Add Bet button exists
    const addBetButton = dialog.locator('button:has-text("Add Bet")');
    const hasAddBetButton = (await addBetButton.count()) > 0;
    console.log(`Has Add Bet button: ${hasAddBetButton}`);
  });
});
