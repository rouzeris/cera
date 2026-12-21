import { expect, test } from "@playwright/test";
import { readLocalData, seedLocalData } from "./local-data";

test("edits a saved cosmetic in place and keeps its routine history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 695 });
  await page.goto("/");
  const saved = {
    id: "original-serum",
    name: "Serun",
    brand: "Ordinari",
    periodAfterOpening: 6,
    category: "serum",
    expirationDate: "2027-12-29",
    image:
      "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
    frequency: { type: "weekly", daysOfWeek: [1, 4] },
  };
  const config = { morning: [saved.id], evening: [] };
  const history = { "2026-12-18": { morning: [saved.id], evening: [] } };
  await seedLocalData(page, [saved], config);
  await page.evaluate(
    (value) => localStorage.setItem("routine_history", JSON.stringify(value)),
    history,
  );
  await page.reload();
  await page.getByRole("tab", { name: "Shelf" }).click();
  await page.getByRole("button", { name: "Edit Serun" }).click();
  await expect(page.getByText("Edit Product", { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Product Name" })).toHaveValue(
    "Serun",
  );
  await expect(page.getByRole("textbox", { name: "Brand" })).toHaveValue(
    "Ordinari",
  );
  await expect(
    page.getByTestId("product-pao").getByRole("textbox"),
  ).toHaveValue("6");

  await page.getByRole("textbox", { name: "Product Name" }).fill("Serum");
  await page.getByRole("textbox", { name: "Brand" }).fill("Ordinary");
  await page.getByText("Save", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Edit Serum" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Edit Serum" })).toBeVisible();
  expect(await readLocalData(page)).toMatchObject({
    products: [{ ...saved, name: "Serum", brand: "Ordinary" }],
    routineConfig: config,
  });
  expect((await readLocalData(page)).products[0].openedAt).toBeUndefined();
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("routine_history")!),
    ),
  ).toEqual(history);

  await page.getByRole("button", { name: "Edit Serum" }).click();
  await page.getByRole("textbox", { name: "Product Name" }).fill("Do not save");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("button", { name: "Edit Serum" })).toBeVisible();
});
