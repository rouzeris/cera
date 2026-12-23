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
