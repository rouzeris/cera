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
    await expect(button("New note")).toBeVisible();
    await context.setOffline(true);
    for (const label of ["Dryness", "Redness"]) {
      await button("New note").click();
      await period.click();
      await expect(button("Face")).toHaveCount(0);
      await button(label).click();
      await save.click();
      await expect(save).toHaveCount(0);
    }
    await button("Period").click();
    await button("New note").click();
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
  const action = page.getByRole("button", { name: "New note", exact: true });
  await expect(page.getByText("Legacy 59", { exact: true })).toBeVisible();
  const box = await action.boundingBox();
  await page.mouse.move(160, 400);
  await page.mouse.wheel(0, 1400);
  await expect(
    page.getByText("Legacy 59", { exact: true }),
  ).not.toBeInViewport();
  expect(await action.boundingBox()).toEqual(box);
  await action.click();
  await page.getByRole("button", { name: "+ After a new product" }).click();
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

test("records an uneventful observation explicitly in either context", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/journal");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const save = button("Save");
  await button("New note").click();
  await button("+ During my period").click();
  await expect(save).toBeDisabled();
  await button("Dryness").click();
  await button("No change").click();
  await expect(button("Dryness")).toHaveAttribute("aria-pressed", "false");
  await button("Redness").click();
  await expect(button("No change")).toHaveAttribute("aria-pressed", "false");
  await button("No change").click();
  await save.click();

  await button("New note").click();
  await button("+ After a new product").click();
  await button("No change").click();
  await expect(save).toBeDisabled();
  await page
    .getByRole("textbox", { name: "Name of the new product" })
    .fill("Test shampoo");
  await button("Hair and scalp").click();
  await expect(button("No change")).toHaveAttribute("aria-pressed", "true");
  await save.click();
  await expect(save).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("No change", { exact: true })).toHaveCount(2);
});

test("swipes a journal form down without recording it", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/journal");
  await page.getByRole("button", { name: "New note" }).click();
  await page
    .getByRole("button", { name: "+ During my period", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeVisible();
  const header = page.getByTestId("journal-sheet-handle");
  const bounds = await header.boundingBox();
  if (!bounds) throw new Error("Missing sheet handle");
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + 14;
  const input = await page.context().newCDPSession(page);
  await input.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await input.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (let dy = 12; dy <= 144; dy += 12) {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y + dy }],
    });
  }
  await input.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await input.detach();
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Entry options/ })).toHaveCount(
    0,
  );
});

test("the floating badge and navigation never permanently cover the oldest entry", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("themeMode", "dark");
    localStorage.setItem(
      "skin_journal_tracks_v1",
      JSON.stringify(
        Array.from({ length: 12 }, (_, i) => ({
          id: "demo-" + i,
          track: "period",
          date: new Date(2026, 10, i + 1).toISOString().slice(0, 10),
          period: true,
          newProduct: "",
          observations: ["unchanged"],
          note: "Demo entry " + i,
        })),
      ),
    );
  });
  await page.goto("/journal");
  const oldest = page.getByText("Demo entry 0", { exact: true });
  const badge = page.getByRole("button", { name: "New note", exact: true });
  await expect(badge).toBeVisible();
  const initial = await badge.boundingBox();
  await page.mouse.move(150, 500);
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 1000);
  await expect(oldest).toBeInViewport();
  await expect
    .poll(
      async () =>
        (await oldest.boundingBox())!.y + (await oldest.boundingBox())!.height,
    )
    .toBeLessThan(initial!.y);
  expect(await badge.boundingBox()).toEqual(initial);
  await badge.click();
  await expect(
    page.getByRole("button", { name: "+ During my period" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(badge).toBeVisible();
});
