import { expect, test, type Locator } from "@playwright/test";

const themes = [
  ["dark", "rgb(244, 182, 194)"],
  ["light", "rgb(112, 66, 56)"],
] as const;

for (const [mode, color] of themes) {
  test(`text editing has theme-colored focus rings in ${mode} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto("/");
    await page.evaluate(
      (theme) => localStorage.setItem("themeMode", theme),
      mode,
    );
    await page.reload();

    async function expectRing(field: Locator, shell = field) {
      await field.focus();
      await expect(field).toBeFocused();
      await expect(shell).toHaveCSS("outline-style", "solid");
      await expect(shell).toHaveCSS("outline-width", "2px");
      await expect(shell).toHaveCSS("outline-color", color);
      if (shell !== field)
        await expect(field).toHaveCSS("outline-style", "none");
    }

    await page.getByRole("tab", { name: "Shelf" }).click();
    await page.getByText("Add First Product").click();
    const name = page.getByRole("textbox", { name: "Product Name" });
    const brand = page.getByRole("textbox", { name: "Brand", exact: true });
    const shells = page.getByTestId("cera-focus-shell");
    await expectRing(name, shells.filter({ has: name }));
    await name.fill("Sample cosmetic");
    await expectRing(brand, shells.filter({ has: brand }));
    await expect(shells.filter({ has: name })).toHaveCSS(
      "outline-style",
      "none",
    );
    const pao = page.getByTestId("product-pao");
    await expectRing(pao.locator("input"), pao);
    await page.getByText("Interval", { exact: true }).click();
    await expectRing(page.getByRole("textbox").filter({ hasNot: name }).last());
    await page.getByRole("button", { name: "Close", exact: true }).click();

    await page.getByRole("tab", { name: "Journal" }).click();
    const search = page.getByRole("textbox", {
      name: "Search products and observations",
    });
    await expectRing(search, page.getByTestId("journal-search-shell"));
    await page.getByRole("button", { name: "New note" }).click();
    await page.getByRole("button", { name: "+ After a new product" }).click();
    await expectRing(page.getByRole("textbox", { name: "Date", exact: true }));
    await expectRing(
      page.getByRole("textbox", { name: "Name of the new product" }),
    );
    await page.getByRole("button", { name: "Note (optional)" }).click();
    await expectRing(page.getByRole("textbox", { name: "Note (optional)" }));
  });
}
