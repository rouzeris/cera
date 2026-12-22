import { expect, test } from "@playwright/test";

test("tab switches keep the header and bottom navigation in place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/");
  const routine = page.getByRole("tab", { name: "Routine" });
  const shelf = page.getByRole("tab", { name: "Shelf" });
  const journal = page.getByRole("tab", { name: "Journal" });
  const settings = page.getByRole("tab", { name: "Settings" });
  const title = page.getByText("My Routine", { exact: true });
  await expect(title).toBeVisible();

  const initialHeader = await title.boundingBox();
  const initialTab = await routine.boundingBox();
  expect(initialHeader).not.toBeNull();
  expect(initialTab).not.toBeNull();

  for (const [tab, label] of [
    [shelf, "My Shelf"],
    [journal, "Skin journal"],
    [settings, "Settings"],
    [routine, "My Routine"],
    [journal, "Skin journal"],
    [shelf, "My Shelf"],
    [routine, "My Routine"],
  ] as const) {
    await tab.click();
    // Settings also appears as a label in the bottom navigation.
    const heading = page.getByText(label, { exact: true }).first();
    await expect(heading).toBeVisible();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    const header = await heading.boundingBox();
    const bottom = await routine.boundingBox();
    expect(Math.abs(header!.y - initialHeader!.y)).toBeLessThanOrEqual(1);
    expect(bottom).toEqual(initialTab);
  }
});
