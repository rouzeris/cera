import { expect, test } from "@playwright/test";
import { seedLocalData } from "./local-data";

test("starts with detailed conflict alerts and remembers compact mode", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("app_locale", "pl");
  });
  await seedLocalData(page, [
    { id: "retinol", name: "Retinol Serum", brand: "Test Brand" },
    { id: "acids", name: "AHA BHA Toner", brand: "Test Brand" },
  ]);
  await page.reload();

  const shelf = page.getByRole("tab", { name: "Półka" });
  const settings = page.getByRole("tab", { name: "Ustawienia" });
  const detailed = page.getByText("Wykryto konflikty składników: 2");
  const compact = page.getByText(
    "Możliwy konflikt: „Retinol Serum” i „AHA BHA Toner”.",
    { exact: true },
  );
  const preference = page.getByRole("switch", {
    name: "Szczegółowe alerty o konfliktach",
  });

  await shelf.click();
  await expect(detailed).toBeVisible();
  await expect(compact).toHaveCount(0);

  await settings.click();
  await expect(preference).toBeChecked();
  await preference.click();
  await expect(preference).not.toBeChecked();

  await shelf.click();
  await expect(detailed).not.toBeVisible();
  await expect(compact).toHaveCount(1);
  await expect(compact).toBeVisible();

  await page.reload();
  await shelf.click();
  await expect(detailed).not.toBeVisible();
  await expect(compact).toBeVisible();

  await settings.click();
  await expect(preference).not.toBeChecked();
  await preference.click();
  await shelf.click();
  await expect(detailed).toBeVisible();
  await expect(compact).toHaveCount(0);
});
