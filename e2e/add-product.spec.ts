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

  test("gives the Polish date more room than PAO on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 695 });
    await page.clock.setFixedTime(new Date(2026, 11, 18, 12));
    await page.evaluate(() => localStorage.setItem("app_locale", "pl"));
    await page.goto("/");
    await page.getByRole("tab", { name: "Półka" }).click();
    await page.getByRole("button", { name: "Dodaj produkt" }).click();

    const date = page.getByTestId("product-start-date");
    const pao = page.getByTestId("product-pao");
    await expect(date).toContainText("18 gru 2026");
    for (const width of [393, 320]) {
      await page.setViewportSize({ width, height: 695 });
      expect((await date.boundingBox())!.width).toBeGreaterThan(
        (await pao.boundingBox())!.width,
      );
      const dateText = date.getByText("18 gru 2026", { exact: true });
      expect(
        await dateText.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return range.getClientRects().length;
        }),
      ).toBe(1);
    }
    const months = pao.getByPlaceholder("12");
    await months.fill("6");
    await expect(months).toHaveValue("6");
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

test("saves a category and can change it without recreating the product", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 695 });
  await page.goto("/");
  await page.getByRole("tab", { name: "Shelf" }).click();
  await page.getByText("Add First Product").click();
  await page.getByPlaceholder(/Niacinamide/).fill("Sample shampoo");
  await page.getByPlaceholder(/The Ordinary/).fill("Brand");
  await page
    .getByRole("button", { name: "Hair and scalp", exact: true })
    .click();
  await page.getByText("Save", { exact: true }).click();
  const categorized = page.getByRole("button", {
    name: "Category: Sample shampoo · Hair and scalp",
    exact: true,
  });
  await expect(categorized).toBeVisible();
  const initial = (await readLocalData(page)).products[0];
  expect(initial.area).toBe("scalp");
  await page.getByRole("button", { name: "Face", exact: true }).click();
  await expect(categorized).toHaveCount(0);
  await page.getByRole("button", { name: "All products", exact: true }).click();
  await categorized.click();
  await page.getByRole("button", { name: "Body", exact: true }).last().click();
  await expect(
    page.getByRole("button", {
      name: "Category: Sample shampoo · Body",
      exact: true,
    }),
  ).toBeVisible();
  const updated = (await readLocalData(page)).products[0];
  expect(updated).toMatchObject({ id: initial.id, area: "body" });
});
