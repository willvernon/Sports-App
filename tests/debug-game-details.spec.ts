import { test, expect } from "@playwright/test";

test.describe("Debug Game Details Issues", () => {
  test("comprehensive page load debugging", async ({ page }) => {
    // Capture all console messages
    const consoleMessages: string[] = [];
    const errorMessages: string[] = [];

    page.on("console", (msg) => {
      const text = `[${msg.type()}] ${msg.text()}`;
      consoleMessages.push(text);
      console.log(text);
    });

    // Capture page errors
    page.on("pageerror", (error) => {
      const errorText = `PAGE ERROR: ${error.message}\n${error.stack}`;
      errorMessages.push(errorText);
      console.error(errorText);
    });

    // Capture failed requests
    page.on("requestfailed", (request) => {
      console.log(
        `REQUEST FAILED: ${request.url()} - ${request.failure()?.errorText}`
      );
    });

    // Track network requests
    const apiRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/")) {
        apiRequests.push(`${request.method()} ${request.url()}`);
        console.log(`API REQUEST: ${request.method()} ${request.url()}`);
      }
    });

    page.on("response", async (response) => {
      if (response.url().includes("/api/")) {
        const status = response.status();
        console.log(`API RESPONSE: ${response.url()} - Status: ${status}`);

        if (status >= 400) {
          try {
            const body = await response.text();
            console.log(`ERROR RESPONSE BODY: ${body}`);
          } catch (e) {
            console.log("Could not read error response body");
          }
        }
      }
    });

    console.log("\n=== NAVIGATING TO /scores ===\n");
    await page.goto("/scores", { waitUntil: "domcontentloaded" });

    // Wait a bit for any dynamic content
    await page.waitForTimeout(3000);

    // Take initial screenshot
    await page.screenshot({
      path: "tests/screenshots/debug-initial-load.png",
      fullPage: true,
    });

    console.log("\n=== CHECKING PAGE CONTENT ===\n");

    // Get all visible text on page
    const bodyText = await page.locator("body").textContent();
    console.log("Page text content:", bodyText?.substring(0, 500));

    // Check for error boundary
    const errorBoundary = page.locator("text=Something went wrong");
    const hasErrorBoundary = await errorBoundary.isVisible().catch(() => false);
    console.log(`Error boundary visible: ${hasErrorBoundary}`);

    // Check for the specific error message we saw
    const missingComponents = page.locator(
      "text=missing required error components"
    );
    const hasMissingComponents = await missingComponents
      .isVisible()
      .catch(() => false);
    console.log(`Missing components error visible: ${hasMissingComponents}`);

    // Check for loading states
    const skeletons = page.locator('[class*="skeleton"]');
    const skeletonCount = await skeletons.count();
    console.log(`Skeleton loaders found: ${skeletonCount}`);

    // Check for game cards
    const gameCards = page.locator(".game-card");
    const gameCardCount = await gameCards.count();
    console.log(`Game cards found: ${gameCardCount}`);

    // Check for specific UI elements
    const header = page.locator("header");
    const hasHeader = (await header.count()) > 0;
    console.log(`Header present: ${hasHeader}`);

    const tabs = page.locator('[role="tab"]');
    const tabCount = await tabs.count();
    console.log(`Tabs found: ${tabCount}`);

    // Check for empty state message
    const emptyState = page.locator("text=No games scheduled");
    const hasEmptyState = await emptyState.isVisible().catch(() => false);
    console.log(`Empty state visible: ${hasEmptyState}`);

    // Get HTML structure
    const mainContent = await page
      .locator("main")
      .innerHTML()
      .catch(() => "Main not found");
    console.log(
      "\nMain content HTML (first 1000 chars):",
      mainContent.substring(0, 1000)
    );

    // Check localStorage
    const localStorage = await page.evaluate(() => {
      const items: Record<string, string> = {};
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key) {
          items[key] = window.localStorage.getItem(key) || "";
        }
      }
      return items;
    });
    console.log("\nLocalStorage:", JSON.stringify(localStorage, null, 2));

    // Check for React Query state
    const reactQueryState = await page.evaluate(() => {
      // Try to access React Query devtools data
      const queryClient = (window as any).__REACT_QUERY_CLIENT__;
      if (queryClient) {
        return "React Query client found";
      }
      return "React Query client not found";
    });
    console.log("React Query state:", reactQueryState);

    console.log("\n=== CONSOLE MESSAGES ===\n");
    consoleMessages.forEach((msg) => console.log(msg));

    console.log("\n=== ERROR MESSAGES ===\n");
    errorMessages.forEach((err) => console.log(err));

    console.log("\n=== API REQUESTS ===\n");
    apiRequests.forEach((req) => console.log(req));

    // Take final screenshot
    await page.screenshot({
      path: "tests/screenshots/debug-final-state.png",
      fullPage: true,
    });

    // Write debug report
    const report = {
      hasErrorBoundary,
      hasMissingComponents,
      gameCardCount,
      skeletonCount,
      tabCount,
      hasEmptyState,
      consoleMessages,
      errorMessages,
      apiRequests,
      localStorage,
      pageText: bodyText?.substring(0, 1000),
    };

    console.log("\n=== FULL DEBUG REPORT ===\n");
    console.log(JSON.stringify(report, null, 2));
  });

  test("check if clicking game card works", async ({ page }) => {
    // Capture console
    page.on("console", (msg) => console.log(`[${msg.type()}] ${msg.text()}`));
    page.on("pageerror", (error) =>
      console.error(`PAGE ERROR: ${error.message}`)
    );

    await page.goto("/scores");
    await page.waitForTimeout(2000);

    // Check if any game cards exist
    const gameCards = page.locator(".game-card");
    const count = await gameCards.count();

    console.log(`Found ${count} game cards`);

    if (count > 0) {
      console.log("Clicking first game card...");
      await page.screenshot({
        path: "tests/screenshots/before-game-click.png",
        fullPage: true,
      });

      await gameCards.first().click();
      await page.waitForTimeout(1000);

      await page.screenshot({
        path: "tests/screenshots/after-game-click.png",
        fullPage: true,
      });

      // Check for dialog
      const dialog = page.locator('[role="dialog"]');
      const dialogVisible = await dialog.isVisible().catch(() => false);
      console.log(`Dialog visible: ${dialogVisible}`);

      if (dialogVisible) {
        const dialogHTML = await dialog.innerHTML();
        console.log("Dialog HTML:", dialogHTML);
      }
    } else {
      console.log("No game cards found to click");

      // Check what's actually on the page
      const pageContent = await page.locator("body").textContent();
      console.log("Page content:", pageContent);
    }
  });
});
