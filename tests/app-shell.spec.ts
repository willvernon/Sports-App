import { test, expect } from "@playwright/test";

test.describe("Launch surfaces", () => {
  test("scores page renders the slate or an empty state", async ({ page }) => {
    await page.goto("/scores");
    const card = page.locator('[data-testid="game-card"]').first();
    const empty = page.getByText("No games", { exact: true });
    await expect(card.or(empty)).toBeVisible({ timeout: 20_000 });
  });

  test("game card opens a game detail route", async ({ page }) => {
    await page.goto("/scores");
    const card = page.locator('[data-testid="game-card"]').first();
    const empty = page.getByText("No games", { exact: true });
    await expect(card.or(empty)).toBeVisible({ timeout: 20_000 });

    if ((await card.count()) === 0) {
      return;
    }

    await card.click();
    await expect(page).toHaveURL(/\/games\//, { timeout: 10_000 });
    await expect(
      page.getByRole("button", { name: /back to scores/i })
    ).toBeVisible();
  });

  test("search and profile pages render", async ({ page }) => {
    await page.goto("/search");
    await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
    await expect(
      page.getByPlaceholder("Players, teams, or games")
    ).toBeVisible();

    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
    await expect(page.getByText("Local Profile")).toBeVisible();
  });
});
