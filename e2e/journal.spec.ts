import { expect, test } from "@playwright/test";
import { seedLocalData } from "./local-data";

for (const width of [375, 393, 430]) {
  test(`offline observations, filters and entry menu at ${width}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto("/journal");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const period = button("+ During my period");
    const product = button("+ After a new product");
    const save = button("Save");
    await expect(period).toBeVisible();
    await context.setOffline(true);
    for (const label of ["Dryness", "Redness"]) {
      await period.click();
      await expect(button("Face")).toHaveCount(0);
      await button(label).click();
      await save.click();
      await expect(save).toHaveCount(0);
    }
    await button("Period").click();
    await product.click();
    await page
      .getByLabel("Name of the new product", { exact: true })
      .fill("Night balm");
    await button("Breakouts").click();
    await button("Body").click();
    await expect(button("Breakouts")).toHaveCount(0);
    await expect(save).toBeDisabled();
    await button("Itching").click();
    await button("Note (optional)").click();
    const note = page.getByRole("textbox", { name: "Note (optional)" });
    await note.fill("Evening");
    await page.setViewportSize({ width, height: 485 });
    await expect(save).toBeInViewport();
    await expect(note).toBeInViewport();
    await save.click();
    await page.setViewportSize({ width, height: 760 });
    await expect(save).toHaveCount(0);
    await expect(page.getByText(/Night balm/)).toHaveCount(0);
    await context.setOffline(false);
    await page.reload();
    const menu = page.getByRole("button", { name: /Entry options/ });
    await expect(menu).toHaveCount(3);
    await page
      .getByPlaceholder("Search products and observations")
      .fill("BALM");
    await expect(menu).toHaveCount(1);
    await expect(page.getByText("Itching", { exact: true })).toBeVisible();
    await menu.click();
    await button("Edit").click();
    await note.fill("Morning");
    await save.click();
    await expect(page.getByText("Morning", { exact: true })).toBeVisible();
    await menu.click();
    await button("Delete").click();
    await expect(page.getByText(/Delete entry for/)).toBeVisible();
    await button("Delete").click();
    await expect(menu).toHaveCount(0);
  });
}

test("legacy history, shelf selection and fixed actions with charts off", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto("/");
  await seedLocalData(page, [
    { id: "s", name: "Shampoo", brand: "A", area: "scalp" },
  ]);
  await page.evaluate(() => {
    localStorage.setItem(
      "appSettings",
      JSON.stringify({ showProductTimelines: false }),
    );
    localStorage.setItem(
      "skin_journal_v1",
      JSON.stringify(
        Array.from({ length: 60 }, (_, i) => ({
          date: new Date(2025, 0, i + 1).toISOString().slice(0, 10),
          period: true,
          newProduct: "Serum",
          observations: ["redness"],
          note: "Legacy " + i,
        })),
      ),
    );
  });
  await page.goto("/journal");
  const action = page.getByRole("button", { name: "+ After a new product" });
  await expect(page.getByText("Legacy 59", { exact: true })).toBeVisible();
  const box = await action.boundingBox();
  await page.mouse.move(160, 400);
  await page.mouse.wheel(0, 1400);
  await expect(
    page.getByText("Legacy 59", { exact: true }),
  ).not.toBeInViewport();
  expect(await action.boundingBox()).toEqual(box);
  await action.click();
  await page.getByRole("button", { name: /Shampoo/ }).click();
  await page.getByRole("button", { name: "Dry hair" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Shampoo · Hair and scalp")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Shampoo · Hair and scalp")).toBeVisible();
  await page
    .getByPlaceholder("Search products and observations")
    .fill("legacy 12");
  await expect(page.getByText("Legacy 12")).toBeVisible();
});
