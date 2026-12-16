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
    page
      .getByTestId("journal-history-entry")
      .getByText("Better in the morning", { exact: true }),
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

test("logs no change in one tap without filling in a skipped day", async ({
  page,
  context,
}) => {
  const firstDay = new Date(2026, 11, 16, 12);
  await page.clock.setFixedTime(firstDay);
  await page.goto("/");
  await page.getByRole("tab", { name: "Journal" }).click();
  await expect(page.getByText("No entries yet.")).toBeVisible();

  await context.setOffline(true);
  await page.getByRole("button", { name: "Save as no change" }).click();
  await expect(page.getByText("Entry saved")).toBeVisible();
  await expect(
    page
      .getByTestId("journal-history-entry")
      .getByText("No change", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Delete entry for/ }),
  ).toHaveCount(1);

  await context.setOffline(false);
  await page.reload();
  await expect(
    page
      .getByTestId("journal-history-entry")
      .getByText("No change", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Redness" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page
      .getByTestId("journal-history-entry")
      .getByText("Redness", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "No change" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );

  await page.getByRole("button", { name: "No change" }).click();
  await page.getByRole("button", { name: "Period" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("No change · Period")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Delete entry for/ }),
  ).toHaveCount(1);
  await page.clock.setFixedTime(new Date(2026, 11, 18, 12));
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Save as no change" }),
  ).toBeVisible();
  await expect(page.getByText("No change · Period")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Delete entry for/ }),
  ).toHaveCount(1);
});
