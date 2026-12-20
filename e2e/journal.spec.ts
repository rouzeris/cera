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
  await page.getByRole("button", { name: /^Earlier entries/ }).click();
  await expect(page.getByText("Old serum", { exact: true })).toBeVisible();
  await expect(page.getByText("Redness · Period")).toBeVisible();
  await page
    .getByRole("button", { name: "After a new product", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Name of the new product" }),
  ).toHaveValue("");
});

test("shows separate dated timelines and filters cosmetic entries by name", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 695 });
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "skin_journal_tracks_v1",
      JSON.stringify([
        {
          date: "2026-12-17",
          track: "period",
          observations: ["redness"],
          period: true,
          newProduct: "",
          note: "First period observation",
        },
        {
          date: "2026-12-19",
          track: "period",
          observations: ["dryness"],
          period: true,
          newProduct: "",
          note: "Second period observation",
        },
        {
          date: "2026-12-17",
          track: "product",
          observations: ["dryness"],
          period: false,
          newProduct: "Sample serum",
          note: "First cosmetic observation",
        },
        {
          date: "2026-12-18",
          track: "product",
          observations: ["breakouts"],
          period: false,
          newProduct: "Sample cream",
          note: "Different cosmetic observation",
        },
        {
          date: "2026-12-19",
          track: "product",
          observations: ["redness"],
          period: false,
          newProduct: "sample serum",
          note: "Second cosmetic observation",
        },
      ]),
    );
  });
  await page.reload();
  await page.getByRole("tab", { name: "Journal" }).click();
  const timeline = page.getByTestId("skin-timeline");
  const days = timeline.getByTestId("skin-timeline-day");
  await expect(
    page.getByRole("heading", { name: "Skin changes during your period" }),
  ).toBeVisible();
  await expect(days).toHaveCount(2);
  await expect(days.first()).toContainText("Second period observation");
  await expect(days.last()).toContainText("First period observation");
  await expect(
    timeline.getByTestId("skin-timeline-line").first(),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "After a new product", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Skin changes after a new product" }),
  ).toBeVisible();
  await expect(days).toHaveCount(3);
  await page.getByRole("button", { name: /^sample serum$/i }).click();
  await expect(days).toHaveCount(2);
  await expect(days.first()).toContainText("Second cosmetic observation");
  await expect(days.last()).toContainText("First cosmetic observation");
  await expect(timeline).not.toContainText("Different cosmetic observation");
  await page.getByRole("button", { name: "All products" }).click();
  await expect(days).toHaveCount(3);
});

test("keeps product areas separate and hides only cosmetic timelines across reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 695 });
  await page.goto("/");
  await page.getByRole("tab", { name: "Journal" }).click();
  await page
    .getByRole("button", { name: "After a new product", exact: true })
    .click();
  const product = page.getByRole("textbox", {
    name: "Name of the new product",
  });
  const note = page.getByRole("textbox", { name: "Note (optional)" });
  const save = page.getByRole("button", { name: "Save", exact: true });
  const timeline = page.getByTestId("skin-timeline");
  async function add(name: string, value: string) {
    await product.fill(name);
    await note.fill(value);
    await save.click();
    await expect(timeline).toContainText(value);
  }
  await add("Face serum", "Face note");
  await page.getByRole("button", { name: "New entry", exact: true }).click();
  await add("Face cream", "Second face note");
  await expect(timeline.getByTestId("skin-timeline-day")).toHaveCount(2);
  await page.getByRole("button", { name: "Body", exact: true }).click();
  await add("Body balm", "Body note");
  await expect(timeline).not.toContainText("Face note");
  await page
    .getByRole("button", { name: "Hair and scalp", exact: true })
    .click();
  await add("Shampoo", "Scalp note");
  await expect(timeline).not.toContainText("Body note");

  await page.getByRole("tab", { name: "Settings" }).click();
  const toggle = page.getByRole("switch", { name: "Product timelines" });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await page.getByRole("tab", { name: "Journal" }).click();
  await page
    .getByRole("button", { name: "After a new product", exact: true })
    .click();
  await page.getByRole("button", { name: "Body", exact: true }).click();
  await expect(timeline).toHaveCount(0);
  await expect(
    page.getByText("Body note", { exact: true }).and(page.locator("span")),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "During my period", exact: true })
    .click();
  await note.fill("Period stayed separate");
  await save.click();
  await expect(timeline).toContainText("Period stayed separate");
  await page.getByRole("tab", { name: "Settings" }).click();
  await toggle.click();
  await page.getByRole("tab", { name: "Journal" }).click();
  await page
    .getByRole("button", { name: "After a new product", exact: true })
    .click();
  await page.getByRole("button", { name: "Body", exact: true }).click();
  await expect(timeline).toContainText("Body note");
});
