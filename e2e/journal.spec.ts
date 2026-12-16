import { expect, test } from "@playwright/test";

test("records and deletes a skin journal entry offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Journal" }).click();
  await expect(page.getByText("No entries yet.")).toBeVisible();

  await context.setOffline(true);
  await page.getByRole("button", { name: "Redness" }).click();
  await page.getByRole("button", { name: "Period" }).click();
  await page
    .getByRole("textbox", { name: "New product used today (optional)" })
    .fill("Test serum");
  await page
    .getByRole("textbox", { name: "Note (optional)" })
    .fill("Dry cheeks at night");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Entry saved")).toBeVisible();

  await context.setOffline(false);
  await page.reload();
  await expect(page.getByText("Test serum", { exact: true })).toBeVisible();
  await expect(page.getByText("Redness · Period")).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Note (optional)" }),
  ).toHaveValue("Dry cheeks at night");
  await page
    .getByRole("textbox", { name: "Note (optional)" })
    .fill("Better in the morning");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByText("Better in the morning", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Delete entry for/ }),
  ).toHaveCount(1);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: /Delete entry for/ }).click();
  await expect(page.getByText("No entries yet.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No entries yet.")).toBeVisible();
});
