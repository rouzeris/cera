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

  test("uses bronze for the active tab and neutral icons in both themes", async ({
    page,
  }) => {
    const tabBar = page.getByRole("tablist").locator("..");
    const tint = tabBar.getByTestId("cera-glass-tint");
    await page.getByText("Dark", { exact: true }).click();
    await expect(tint).toHaveCSS("background-color", "rgba(48, 34, 30, 0.72)");
    const activeTab = page
      .getByRole("tab", { name: "Settings" })
      .getByText("Settings");
    const iconColor = (name: string) =>
      page
        .getByRole("tab", { name, exact: true })
        .locator("svg")
        .evaluateAll((icons) => {
          const shown = icons.find((icon) =>
            icon.checkVisibility({ checkOpacity: true }),
          );
          return shown && getComputedStyle(shown).stroke;
        });
    await expect(activeTab).toHaveCSS("color", "rgb(221, 162, 114)");
    await expect.poll(() => iconColor("Settings")).toBe("rgb(221, 162, 114)");
    await expect.poll(() => iconColor("Shelf")).toBe("rgb(214, 207, 202)");
    await page.reload();
    await expect(tint).toHaveCSS("background-color", "rgba(48, 34, 30, 0.72)");
    await page.getByText("Light", { exact: true }).click();
    await expect(tint).toHaveCSS(
      "background-color",
      "rgba(241, 229, 223, 0.72)",
    );
    await expect(activeTab).toHaveCSS("color", "rgb(136, 80, 45)");
    await expect.poll(() => iconColor("Settings")).toBe("rgb(136, 80, 45)");
    await expect.poll(() => iconColor("Shelf")).toBe("rgb(96, 91, 88)");
  });

  test("settings inherits the themed tab gradient and subtle selected rows", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    const heading = page.getByRole("heading", { name: "Settings" });
    for (const [label, expectedGradient, selectedSurface] of [
      ["Dark", "rgb(16, 10, 8)", "rgb(48, 34, 30)"],
      ["Light", "rgb(243, 232, 226)", "rgb(241, 229, 223)"],
    ]) {
      await page.getByText(label, { exact: true }).click();
      await expect(page.getByTestId("tabs-background")).toHaveCSS(
        "background-image",
        new RegExp(expectedGradient.replace(/[()]/g, "\\$&")),
      );
      // A transparent contentStyle alone isn't sufficient when an inner
      // navigator paints its own opaque default background above the gradient.
      const backgrounds = await heading.evaluate((element) => {
        const result = [];
        let parent: HTMLElement | null = element;
        while (parent && parent.dataset.testid !== "tabs-background") {
          result.push(getComputedStyle(parent).backgroundColor);
          parent = parent.parentElement;
        }
        return { result, reachedGradient: parent !== null };
      });
      expect(backgrounds.reachedGradient).toBe(true);
      expect(
        backgrounds.result.every((color) => color === "rgba(0, 0, 0, 0)"),
      ).toBe(true);
      await expect(
        page.getByText(label, { exact: true }).locator(".."),
      ).toHaveCSS("background-color", selectedSurface);
      await page.getByRole("tab", { name: "Journal" }).click();
      await page.getByRole("tab", { name: "Settings" }).click();
      await expect(heading).toBeVisible();
    }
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
