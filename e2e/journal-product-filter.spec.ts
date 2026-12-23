import { expect, test, type Page } from "@playwright/test";
import { readLocalData, seedLocalData } from "./local-data";

const base = {
  track: "product",
  area: "face",
  period: false,
  newProduct: "Hydrating Serum",
  observations: ["dryness"],
};
const productEntries = [
  {
    ...base,
    id: "face-serum",
    date: "2026-12-20",
    note: "Face serum: dryness",
  },
  {
    ...base,
    id: "face-serum-neutral",
    date: "2026-12-18",
    newProduct: "  HYDRATING   SERUM  ",
    observations: ["unchanged"],
    note: "Face serum: calmer",
  },
  {
    ...base,
    id: "face-balm",
    date: "2026-12-17",
    newProduct: "Face Balm",
    note: "Face balm: dryness",
  },
  {
    ...base,
    id: "body-serum",
    area: "body",
    date: "2026-12-16",
    note: "Body serum: dryness",
  },
  {
    ...base,
    id: "body-lotion",
    area: "body",
    date: "2026-12-15",
    newProduct: "Body Lotion",
    observations: ["itch"],
    note: "Body lotion: itch",
  },
  {
    ...base,
    id: "scalp-wash",
    area: "scalp",
    date: "2026-12-14",
    newProduct: "Scalp Wash",
    observations: ["flaking"],
    note: "Scalp wash: flaking",
  },
  {
    id: "period",
    track: "period",
    date: "2026-12-20",
    period: true,
    newProduct: "",
    observations: ["redness"],
    note: "Separate period observation",
  },
];
const legacyEntries = [
  {
    id: "legacy-combined",
    date: "2026-12-13",
    period: true,
    newProduct: "Old Cream",
    observations: ["redness"],
    note: "Earlier combined observation",
  },
  {
    id: "legacy-note",
    date: "2026-12-12",
    period: false,
    newProduct: "",
    observations: [],
    note: "Earlier note without context",
  },
];

async function seed(page: Page) {
  await page.goto("/");
  // The old product is now categorized on the shelf, not retroactively in history.
  await seedLocalData(page, [
    { id: "old", name: "Old Cream", brand: "Demo", area: "face" },
  ]);
  await page.evaluate(
    ({ productEntries, legacyEntries }) => {
      localStorage.setItem(
        "skin_journal_tracks_v1",
        JSON.stringify(productEntries),
      );
      localStorage.setItem("skin_journal_v1", JSON.stringify(legacyEntries));
      localStorage.setItem("app_locale", "en");
    },
    { productEntries, legacyEntries },
  );
  await page.goto("/journal");
}

test("filters recorded product history by category and normalized name without altering entries", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.clock.setFixedTime(new Date(2026, 11, 23, 12));
  await seed(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const entries = page.getByRole("button", { name: /Entry options/ });
  const category = page.getByTestId("journal-category-filter");
  const product = page.getByTestId("journal-product-filter");

  await expect(entries).toHaveCount(9);
  await expect(category).toHaveCount(0);
  await button("Products").click();
  await expect(entries).toHaveCount(7);
  await expect(category).toHaveAccessibleName("Category: All categories");
  await expect(product).toHaveAccessibleName("Product: All products");
  for (const selector of [category, product]) {
    expect((await selector.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await product.click();
  await expect(button("Hydrating Serum")).toHaveCount(1);
  await button("Hydrating Serum").click();
  await expect(entries).toHaveCount(3);
  await expect(page.getByText("Body serum: dryness")).toBeVisible();

  await category.click();
  await button("Face").click();
  await expect(product).toHaveAccessibleName("Product: All products");
  await expect(entries).toHaveCount(3);
  await expect(page.getByText("Earlier combined observation")).toHaveCount(0);
  await product.click();
  await expect(button("Body Lotion")).toHaveCount(0);
  await expect(button("Hydrating Serum")).toHaveCount(1);
  await button("Hydrating Serum").click();
  await expect(entries).toHaveCount(2);
  await expect(page.getByText("No change", { exact: true })).toBeVisible();
  await expect(page.getByText("Dec 19", { exact: true })).toHaveCount(0);
  const search = page.getByPlaceholder("Search products and observations");
  await search.fill("calmer");
  await expect(entries).toHaveCount(1);
  await search.fill("");

  await category.click();
  await button("Body").click();
  await expect(product).toHaveAccessibleName("Product: All products");
  await expect(entries).toHaveCount(2);
  await product.click();
  await expect(button("Face Balm")).toHaveCount(0);
  await button("Body Lotion").click();
  await expect(entries).toHaveCount(1);
  await expect(page.getByText("Body lotion: itch")).toBeVisible();

  await category.click();
  await button("Hair and scalp").click();
  await expect(entries).toHaveCount(1);
  await expect(page.getByText("Scalp wash: flaking")).toBeVisible();
  await category.click();
  await button("Uncategorized").click();
  await expect(entries).toHaveCount(1);
  await expect(page.getByText("Earlier combined observation")).toBeVisible();
  await expect(
    page.getByText("During my period · After a new product"),
  ).toBeVisible();

  await button("Period").click();
  await expect(category).toHaveCount(0);
  await expect(entries).toHaveCount(2);
  await expect(page.getByText("Separate period observation")).toBeVisible();
  await button("All").click();
  await expect(entries).toHaveCount(9);
  const persisted = await page.evaluate(() => ({
    products: JSON.parse(localStorage.getItem("skin_journal_tracks_v1")!),
    legacy: JSON.parse(localStorage.getItem("skin_journal_v1")!),
  }));
  expect(persisted.products).toEqual(productEntries);
  expect(persisted.legacy).toEqual(legacyEntries);
});

test("disabling timeline persists, keeps product filters and entries, and does not affect period history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 852 });
  await seed(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const marker = page
    .getByTestId("journal-timeline-marker")
    .filter({ visible: true });
  const line = page.getByTestId("journal-timeline-line");
  const entries = page.getByRole("button", { name: /Entry options/ });
  await button("Products").click();
  await expect(entries).toHaveCount(7);
  await expect(marker).toHaveCount(7);
  await expect(line).toHaveCount(7);

  await page.getByRole("tab", { name: "Settings" }).click();
  const toggle = page.getByLabel("Product timelines", { exact: true });
  await toggle.click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("appSettings")!).showProductTimelines,
      ),
    )
    .toBe(false);
  await page.reload();
  await page.getByRole("tab", { name: "Journal" }).click();
  await button("Products").click();
  await expect(entries).toHaveCount(7);
  await expect(marker).toHaveCount(0);
  await expect(line).toHaveCount(0);
  await page.getByTestId("journal-category-filter").click();
  await button("Face").click();
  await expect(entries).toHaveCount(3);
  await button("Period").click();
  await expect(entries).toHaveCount(2);
  await expect(marker).toHaveCount(2);
  await expect(line).toHaveCount(2);

  // History is independent of the shelf, including the old combined entry.
  await page.getByRole("tab", { name: "Shelf" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await button("Delete Old Cream").click();
  await expect
    .poll(async () => (await readLocalData(page)).products.length)
    .toBe(0);
  await page.getByRole("tab", { name: "Journal" }).click();
  await button("Products").click();
  await page.getByTestId("journal-category-filter").click();
  await button("Uncategorized").click();
  await page.getByTestId("journal-product-filter").click();
  await button("Old Cream").click();
  await expect(page.getByText("Earlier combined observation")).toBeVisible();
  await expect(marker).toHaveCount(0);
});

test("filter labels remain usable in Polish and Ukrainian at mobile widths", async ({
  page,
}) => {
  await seed(page);
  for (const [locale, width, filterLabel, categoryLabel, productLabel] of [
    [
      "pl",
      375,
      "Kosmetyki",
      "Kategoria: Wszystkie kategorie",
      "Kosmetyk: Wszystkie kosmetyki",
    ],
    ["ua", 430, "Косметика", "Категорія: Усі категорії", "Засіб: Усі засоби"],
  ] as const) {
    await page.setViewportSize({ width, height: 852 });
    await page.evaluate(
      (language) => localStorage.setItem("app_locale", language),
      locale,
    );
    await page.reload();
    await page.getByRole("button", { name: filterLabel, exact: true }).click();
    const category = page.getByTestId("journal-category-filter");
    const product = page.getByTestId("journal-product-filter");
    await expect(category).toHaveAccessibleName(categoryLabel);
    await expect(product).toHaveAccessibleName(productLabel);
    for (const selector of [category, product]) {
      const box = (await selector.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    await expect(page.getByTestId("journal-timeline-marker")).toHaveCount(7);
  }
});
