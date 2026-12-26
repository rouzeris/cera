import { expect, test } from "@playwright/test";
import { seedLocalData, readLocalData } from "./local-data";

const samplePhoto =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

test("decorative placeholders never replace product photos in either theme", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/");
  const products = [
    { id: "face", name: "Sample cream", brand: "Demo", area: "face" },
    { id: "body", name: "Sample lotion", brand: "Demo", area: "body" },
    { id: "scalp", name: "Sample shampoo", brand: "Demo", area: "scalp" },
    { id: "unassigned", name: "Sample cosmetic", brand: "Demo" },
    { id: "photo", name: "With photo", brand: "Demo", image: samplePhoto },
  ];
  await seedLocalData(page, products);

  for (const mode of ["dark", "light"]) {
    await page.evaluate(
      (theme) => localStorage.setItem("themeMode", theme),
      mode,
    );
    await page.reload();
    await page.getByRole("tab", { name: "Shelf" }).click();
    await expect(page.getByTestId("product-placeholder")).toHaveCount(4);
    await expect(page.getByTestId("product-photo")).toHaveCount(1);
    const frame = page.getByTestId("product-placeholder").first();
    await expect(frame).toHaveCSS("border-top-width", "1px");
    await expect(frame).toHaveCSS("border-radius", "12px");
    await expect(page.getByTestId("product-photo")).toHaveCSS(
      "border-top-width",
      "0px",
    );
    // Verify that the approved illustrations really load (not initials or
    // broken images), and that the photo has not been replaced by an asset.
    const sources = await page
      .getByTestId("product-placeholder")
      .locator("img")
      .evaluateAll((images) =>
        images.map((image) => ({
          src: (image as HTMLImageElement).currentSrc,
          loaded: (image as HTMLImageElement).naturalWidth > 0,
        })),
      );
    expect(sources).toHaveLength(4);
    expect(sources.every((image) => image.loaded)).toBe(true);
    expect(new Set(sources.map((image) => image.src)).size).toBe(4);
    const persisted = await readLocalData(page);
    expect(
      persisted.products.find(
        (product: { id: string }) => product.id === "photo",
      ).image,
    ).toBe(samplePhoto);
  }
});

test("matches the approved mobile layout with an outlined date and a centered note badge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.clock.setFixedTime(new Date(2026, 11, 22, 12));
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("themeMode", "dark"));
  await page.reload();
  await expect(page.getByRole("heading", { name: "My Routine" })).toBeVisible();
  await expect(page.getByLabel("cera.", { exact: true })).toHaveCount(0);
  const days = page.getByRole("tablist").first().getByRole("tab");
  await expect(days).toHaveCount(7);
  const dec22 = page.getByRole("tab", { name: "Tuesday, December 22" });
  await expect(dec22).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Previous day" }).click();
  await expect(
    page.getByRole("tab", { name: "Monday, December 21" }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Next day" }).click();
  await expect(dec22).toHaveAttribute("aria-selected", "true");

  await page.getByRole("tab", { name: "Journal" }).click();
  const badge = page.getByRole("button", { name: "New note", exact: true });
  await expect(badge).toBeInViewport();
  const badgeBox = (await badge.boundingBox())!;
  expect(badgeBox.x + badgeBox.width / 2).toBeCloseTo(393 / 2, 0);
  await badge.click();
  const period = page.getByRole("button", {
    name: "+ During my period",
    exact: true,
  });
  const product = page.getByRole("button", {
    name: "+ After a new product",
    exact: true,
  });
  await expect(period).toBeInViewport();
  await expect(product).toBeInViewport();
  const first = (await period.boundingBox())!;
  const second = (await product.boundingBox())!;
  expect(first.x).toBeCloseTo(second.x, 0);
  expect(first.width).toBeCloseTo(second.width, 0);
  expect(first.y + first.height).toBeLessThan(second.y);
});

test("journal actions and footer retain themed glass instead of primary fills", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/");
  for (const mode of ["dark", "light"]) {
    await page.evaluate(
      (theme) => localStorage.setItem("themeMode", theme),
      mode,
    );
    await page.reload();
    await page.getByRole("tab", { name: "Journal" }).click();
    const period = page.getByRole("button", { name: "+ During my period" });
    const product = page.getByRole("button", { name: "+ After a new product" });
    await expect(
      page.getByRole("button", { name: "Privacy", exact: true }),
    ).toHaveCount(0);
    const filter = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const neutralBorder =
      mode === "dark" ? "rgb(103, 64, 68)" : "rgb(185, 155, 144)";
    await expect(filter("All")).toHaveCSS(
      "background-color",
      "rgb(207, 23, 67)",
    );
    for (const name of ["Period", "Products"]) {
      await expect(filter(name)).toHaveCSS("border-top-color", neutralBorder);
    }
    await filter("Period").click();
    await expect(filter("Period")).toHaveCSS(
      "background-color",
      "rgb(207, 23, 67)",
    );
    await expect(filter("All")).toHaveCSS("border-top-color", neutralBorder);
    await page.getByRole("button", { name: "New note" }).click();
    // Include noninteractive glass layers in hit testing to verify paint order.
    const hitTest = await page.addStyleTag({
      content: '[role="button"] * {pointer-events:auto !important}',
    });
    for (const action of [period, product]) {
      const label = action.getByText(/During my period|After a new product/);
      await expect(label).toBeVisible();
      await expect(action.locator("svg")).toHaveCSS(
        "stroke",
        await label.evaluate((text) => getComputedStyle(text).color),
      );
      expect(
        await label.evaluate((text) => {
          const { x, y, width, height } = text.getBoundingClientRect();
          const top = document.elementFromPoint(x + width / 2, y + height / 2);
          return text.contains(top);
        }),
      ).toBe(true);
      await expect(action).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(action.getByTestId("cera-glass-blur")).toHaveCSS(
        "backdrop-filter",
        /blur\(/,
      );
    }
    await hitTest.evaluate((style) => style.remove());
    await expect(page.getByTestId("cera-glass-blur")).toHaveCount(2);
    await period.click();
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByRole("button", { name: "New note" }).click();
    await product.click();
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
  }
});
