import { expect, test } from "@playwright/test";

test("records and edits two separate observations offline on the same day", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 393, height: 695 });
  await page.goto("/");
  await page.getByRole("tab", { name: "Journal" }).click();
  const period = page.getByRole("button", {
    name: "During my period",
    exact: true,
  });
  const product = page.getByRole("button", {
    name: "After a new product",
    exact: true,
  });
  const note = page.getByRole("textbox", { name: "Note (optional)" });
  const name = page.getByRole("textbox", { name: "Name of the new product" });
  const save = page.getByRole("button", { name: "Save", exact: true });
  await expect(page.getByText("No entries yet.")).toBeVisible();

  await context.setOffline(true);
  await expect(name).toHaveCount(0);
  await page.getByRole("button", { name: "Redness" }).click();
  await note.fill("Period observation");
  await product.click();
  await expect(note).toHaveValue("");
  await page.getByRole("button", { name: "Dryness" }).click();
  await expect(save).toBeDisabled();
  await name.fill("Test serum");
  await note.fill("Cosmetic observation");
  await save.click();
  await expect(page.getByText("Entry saved")).toBeVisible();
  await expect(page.getByText("Test serum", { exact: true })).toBeVisible();

  await period.click();
  await expect(note).toHaveValue("Period observation");
  await save.click();
  await expect(
    page
      .getByText("Period observation", { exact: true })
      .and(page.locator("span")),
  ).toBeVisible();
  await expect(page.getByText("Test serum", { exact: true })).toHaveCount(0);
  await context.setOffline(false);
  await page.reload();
  await expect(note).toHaveValue("Period observation");
  await note.fill("Edited period observation");
  await save.click();
  await expect(
    page
      .getByText("Edited period observation", { exact: true })
      .and(page.locator("span")),
  ).toBeVisible();

  await product.click();
  await expect(name).toHaveValue("Test serum");
  await expect(note).toHaveValue("Cosmetic observation");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: /Delete entry for/ }).click();
  await expect(page.getByText("No entries yet.")).toBeVisible();
  await period.click();
  await expect(note).toHaveValue("Edited period observation");
});

test("keeps earlier combined observations visible without copying their symptoms", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "skin_journal_v1",
      JSON.stringify([
        {
          date: "2026-12-18",
          observations: ["redness"],
          period: true,
          newProduct: "Old serum",
          note: "Earlier note",
        },
      ]),
    );
  });
  await page.reload();
  await page.getByRole("tab", { name: "Journal" }).click();
  await expect(page.getByText("No entries yet.")).toBeVisible();
  await page.getByRole("button", { name: "Earlier entries (1)" }).click();
  await expect(page.getByText("Old serum", { exact: true })).toBeVisible();
  await expect(page.getByText("Redness · Period")).toBeVisible();
  await page
    .getByRole("button", { name: "After a new product", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Name of the new product" }),
  ).toHaveValue("");
});
