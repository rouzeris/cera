import { test, expect } from "@playwright/test";

test.describe("Settings & Preferences", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator("text=Settings").first().click();
    await page.waitForTimeout(300);
  });

  test("switch theme and verify persistence", async ({ page }) => {
    // 1. Verify all theme options visible
    await expect(page.getByText("Light")).toBeVisible();
    await expect(page.getByText("Dark")).toBeVisible();
    await expect(page.getByText("Auto")).toBeVisible();

    // 2. Switch to dark theme
    await page.getByText("Dark").click();
    await page.waitForTimeout(200);

    // 3. Verify theme saved
    let theme = await page.evaluate(() => localStorage.getItem("themeMode"));
    expect(theme).toBe("dark");

    // 4. Switch to light theme
    await page.getByText("Light").click();
    await page.waitForTimeout(200);
    theme = await page.evaluate(() => localStorage.getItem("themeMode"));
    expect(theme).toBe("light");

    // 5. Reload and verify persistence
    await page.reload();
    await page.locator("text=Settings").first().click();
    theme = await page.evaluate(() => localStorage.getItem("themeMode"));
    expect(theme).toBe("light");
  });

  test("renders the new espresso navigation palette in both themes", async ({
    page,
  }) => {
    const tabBar = page.getByRole("tablist").locator("..");
    const tint = tabBar.getByTestId("cera-glass-tint");
    await page.getByText("Dark", { exact: true }).click();
    await expect(tint).toHaveCSS("background-color", "rgba(48, 34, 30, 0.72)");
    const activeTab = page
      .getByRole("tab", { name: "Settings" })
      .getByText("Settings");
    const activeIcon = page
      .getByRole("tab", { name: "Settings" })
      .locator('svg[stroke="#FF716A" i], svg[stroke="#BC263A" i]');
    await expect(activeTab).toHaveCSS("color", "rgb(255, 113, 106)");
    await expect(activeIcon).toHaveCSS("stroke", "rgb(255, 113, 106)");
    await page.reload();
    await expect(tint).toHaveCSS("background-color", "rgba(48, 34, 30, 0.72)");
    await page.getByText("Light", { exact: true }).click();
    await expect(tint).toHaveCSS(
      "background-color",
      "rgba(241, 229, 223, 0.72)",
    );
    await expect(activeTab).toHaveCSS("color", "rgb(188, 38, 58)");
    await expect(activeIcon).toHaveCSS("stroke", "rgb(188, 38, 58)");
  });

  test("access legal and support options", async ({ page }) => {
    // 1. Verify support options
    await expect(page.getByText("Contact Support")).toBeVisible();
    await expect(page.getByText("help@cera.love")).toBeVisible();
    await expect(page.getByText("Rate the App")).toBeVisible();

    // 2. Verify legal links
    await expect(page.getByText("Privacy Policy")).toBeVisible();
    await expect(page.getByText("Terms of Service")).toBeVisible();

    // 3. Verify version displayed
    await expect(page.getByText("Version 1.0.0")).toBeVisible();
  });
});
