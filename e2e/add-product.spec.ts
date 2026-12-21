import { test, expect } from "@playwright/test";
import { readLocalData } from "./local-data";

test.describe("Add Product Form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByRole("tab", { name: "Shelf" }).click();
    await page.getByText("Add First Product").click();
  });

  test("complete product form with all frequency and routine options", async ({
    page,
  }) => {
    // 1. Verify form opened
    await expect(page.getByText("Add Product", { exact: true })).toBeVisible();

    // 2. Fill basic details
    await page.getByPlaceholder(/Niacinamide/).fill("AHA/BHA Peel");
    await page.getByPlaceholder(/The Ordinary/).fill("The Ordinary");

    // 3. Test interval frequency option
    await page.getByText("Interval").click();
    await expect(page.getByText("Repeat every")).toBeVisible();

    // 4. Switch back to daily
    await page.getByText("Daily").click();

    // 6. Select both morning and evening
    await page.getByText("Morning", { exact: true }).first().click();
    await page.getByText("Evening", { exact: true }).first().click();

    // 7. Save product
    await page.getByText("Save").click();

    // 8. Verify modal closed and product saved
    await expect(
      page.getByText("Add Product", { exact: true }),
    ).not.toBeVisible();
    await expect(page.getByText("AHA/BHA Peel").first()).toBeVisible();

    // 9. Verify routine assignment in localStorage
    const { products, routineConfig } = await readLocalData(page);
    expect(routineConfig.morning).toContain(products[0].id);
    expect(routineConfig.evening).toContain(products[0].id);
  });

  test("keeps long product names and brands visible on a narrow screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const name = page.getByRole("textbox", { name: "Product Name" });
    const brand = page.getByRole("textbox", { name: "Brand", exact: true });
    const fullName =
      "Intensywnie nawilżające serum do twarzy z ceramidami i kwasem hialuronowym";
    const fullBrand =
      "LaboratoriumNaturalnejPielęgnacjiBardzoDługaNazwaBezSpacji";
    const shortHeight = await name.evaluate((element) => element.clientHeight);

    await name.fill(fullName);
    await brand.fill(fullBrand);
    for (const field of [name, brand]) {
      await expect
        .poll(() => field.evaluate((element) => element.clientHeight))
        .toBeGreaterThan(shortHeight);
      await expect
        .poll(() =>
          field.evaluate(
            (element) => element.scrollHeight - element.clientHeight,
          ),
        )
        .toBeLessThanOrEqual(1);
    }
    const labelBounds = await page
      .getByText("Product Name", { exact: true })
      .boundingBox();
    const nameBounds = await name.boundingBox();
    expect(
      nameBounds!.y - (labelBounds!.y + labelBounds!.height),
    ).toBeGreaterThanOrEqual(6);

    await name.fill("Serum");
    await expect
      .poll(() => name.evaluate((element) => element.clientHeight))
      .toBe(shortHeight);
    await name.fill(fullName);
    await page.getByText("Save", { exact: true }).click();
    const { products } = await readLocalData(page);
    expect(products[0]).toMatchObject({ name: fullName, brand: fullBrand });
  });

  test("save product with weekly frequency", async ({ page }) => {
    // 1. Fill required fields
    await page.getByPlaceholder(/Niacinamide/).fill("Weekly Treatment");
    await page.getByPlaceholder(/The Ordinary/).fill("Brand");

    // 2. Select weekly frequency
    await page.getByText("Specific Days").click();

    // 3. Save
    await page.getByText("Save").click();

    // 4. Verify saved with weekly frequency
    const { products } = await readLocalData(page);
    expect(products[0].name).toBe("Weekly Treatment");
    expect(products[0].frequency.type).toBe("weekly");
  });
});
