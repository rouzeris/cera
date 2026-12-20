import { beforeEach, expect, mock, test } from "bun:test";

const storage = new Map<string, string>();
let deletedImageDirectories = 0;
let imageDirectoryDeletionError: Error | undefined;

mock.module("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => storage.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      await Promise.resolve();
      storage.set(key, value);
    },
    multiRemove: async (keys: string[]) => {
      await Promise.resolve();
      keys.forEach((key) => storage.delete(key));
    },
  },
}));

mock.module("@/utils/product-image", () => ({
  persistProductImage: (uri: string) => uri,
  deleteProductImage: () => undefined,
  deleteAllProductImages: () => {
    deletedImageDirectories++;
    if (imageDirectoryDeletionError) throw imageDirectoryDeletionError;
  },
}));

const {
  clearLocalData,
  createProduct,
  deleteSkinJournalEntry,
  readSkinJournal,
  saveSkinJournalEntry,
  localDataKeys,
  readProducts,
  readRoutineConfig,
  readRoutineHistory,
  removeProduct,
  toggleRoutineCompletion,
} = await import("./local-data");

beforeEach(() => {
  storage.clear();
  deletedImageDirectories = 0;
  imageDirectoryDeletionError = undefined;
});

test("serializes concurrent product creation", async () => {
  await Promise.all([
    createProduct({
      product: { name: "First", brand: "Brand" },
      times: ["morning"],
    }),
    createProduct({
      product: { name: "Second", brand: "Brand" },
      times: ["evening"],
    }),
  ]);

  const products = await readProducts();
  const routines = await readRoutineConfig();
  expect(products.map(({ name }) => name)).toEqual(["First", "Second"]);
  expect(routines.morning).toEqual([products[0].id]);
  expect(routines.evening).toEqual([products[1].id]);
});

test("does not resurrect a concurrently removed product", async () => {
  storage.set(
    localDataKeys.legacyCosmetics,
    JSON.stringify([{ id: "old", name: "Old", brand: "Brand" }]),
  );
  storage.set(
    localDataKeys.legacyRoutineConfig,
    JSON.stringify({ morning: ["old"], evening: ["old"] }),
  );

  await Promise.all([
    createProduct({
      product: { name: "New", brand: "Brand" },
      times: ["morning"],
    }),
    removeProduct("old"),
  ]);

  const products = await readProducts();
  const routines = await readRoutineConfig();
  expect(products.map(({ name }) => name)).toEqual(["New"]);
  expect(routines.morning).toEqual([products[0].id]);
  expect(routines.evening).toEqual([]);
  expect(JSON.parse(storage.get(localDataKeys.state)!)).toEqual({
    version: 1,
    products,
    routineConfig: routines,
  });
});

test("serializes concurrent routine completion updates", async () => {
  await Promise.all([
    toggleRoutineCompletion({
      date: "2026-07-14",
      timeOfDay: "morning",
      productId: "cleanser",
    }),
    toggleRoutineCompletion({
      date: "2026-07-14",
      timeOfDay: "morning",
      productId: "serum",
    }),
  ]);

  expect(await readRoutineHistory()).toEqual({
    "2026-07-14": { morning: ["cleanser", "serum"], evening: [] },
  });
});

test("clears data after an in-flight create and deletes managed images", async () => {
  await Promise.all([
    createProduct({
      product: { name: "New", brand: "Brand" },
      imageUri: "file:///new.jpg",
      times: ["morning"],
    }),
    clearLocalData(),
  ]);

  expect(await readProducts()).toEqual([]);
  expect(await readRoutineConfig()).toEqual({ morning: [], evening: [] });
  expect(await readRoutineHistory()).toEqual({});
  expect(deletedImageDirectories).toBe(1);
});

test("keeps data when managed images cannot be deleted", async () => {
  await createProduct({
    product: { name: "Before failure", brand: "Brand" },
    imageUri: "file:///before.jpg",
    times: ["morning"],
  });

  imageDirectoryDeletionError = new Error("image cleanup failed");

  await expect(clearLocalData()).rejects.toThrow("image cleanup failed");
  expect(deletedImageDirectories).toBe(1);

  // Nothing was wiped, so the user still sees their products and can retry.
  expect((await readProducts()).map(({ name }) => name)).toEqual([
    "Before failure",
  ]);
  expect((await readRoutineConfig()).morning).toHaveLength(1);

  imageDirectoryDeletionError = undefined;
  await clearLocalData();
  expect(await readProducts()).toEqual([]);
  expect(await readRoutineConfig()).toEqual({ morning: [], evening: [] });
});

test("never reuses a product id", async () => {
  const realRandom = Math.random;
  // First two draws collide; the third is free.
  const draws = [0.5, 0.5, 0.25];
  let draw = 0;
  Math.random = () => draws[draw++] ?? realRandom();

  try {
    await createProduct({ product: { name: "First", brand: "B" }, times: [] });
    await createProduct({ product: { name: "Second", brand: "B" }, times: [] });
  } finally {
    Math.random = realRandom;
  }

  const ids = (await readProducts()).map(({ id }) => id);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  expect(draw).toBe(3);
});

test("keeps local journal observations ordered and updates the same day", async () => {
  const entry = {
    date: "2026-12-15",
    observations: ["redness"] as const,
    period: true,
    newProduct: " Test serum ",
    note: " Mild redness ",
  };
  await Promise.all([
    saveSkinJournalEntry({ ...entry, observations: [...entry.observations] }),
    saveSkinJournalEntry({
      ...entry,
      date: "2026-12-16",
      observations: ["dryness"],
      period: false,
    }),
  ]);
  await saveSkinJournalEntry({ ...entry, observations: ["breakouts"] });
  expect(await readSkinJournal()).toEqual([
    {
      ...entry,
      date: "2026-12-16",
      observations: ["dryness"],
      period: false,
      newProduct: "Test serum",
      note: "Mild redness",
    },
    {
      ...entry,
      observations: ["breakouts"],
      newProduct: "Test serum",
      note: "Mild redness",
    },
  ]);
  await deleteSkinJournalEntry("2026-12-15");
  expect((await readSkinJournal()).map(({ date }) => date)).toEqual([
    "2026-12-16",
  ]);
  await clearLocalData();
  expect(await readSkinJournal()).toEqual([]);
});

test("keeps period, cosmetic, and earlier entries independent on the same day", async () => {
  const date = "2026-12-19";
  const earlier = {
    date,
    observations: ["redness" as const],
    period: true,
    newProduct: "Earlier serum",
    note: "Old note",
  };
  const period = {
    ...earlier,
    track: "period" as const,
    newProduct: "",
    note: "Period note",
  };
  const product = {
    ...earlier,
    track: "product" as const,
    period: false,
    newProduct: "New serum",
    note: "Product note",
  };

  await saveSkinJournalEntry(earlier);
  const oldStorage = storage.get(localDataKeys.skinJournal);
  await Promise.all([
    saveSkinJournalEntry(period),
    saveSkinJournalEntry(product),
  ]);
  await saveSkinJournalEntry({ ...period, note: "Edited period note" });
  expect(await readSkinJournal()).toEqual(
    expect.arrayContaining([
      earlier,
      product,
      { ...period, note: "Edited period note" },
    ]),
  );
  expect(await readSkinJournal()).toHaveLength(3);
  expect(storage.get(localDataKeys.skinJournal)).toBe(oldStorage);

  await deleteSkinJournalEntry(date, "period");
  expect(await readSkinJournal()).toEqual([earlier, product]);
  await deleteSkinJournalEntry(date);
  expect(await readSkinJournal()).toEqual([product]);
  await clearLocalData();
  expect(await readSkinJournal()).toEqual([]);
});

test("keeps multiple product observations per day and deletes only the selected entry", async () => {
  const date = "2026-12-20";
  const shared = {
    date,
    track: "product" as const,
    period: false,
    observations: ["dryness" as const],
    note: "Original",
  };
  const face = { ...shared, area: "face" as const, newProduct: "Test serum" };
  const body = { ...shared, area: "body" as const, newProduct: "Test serum" };
  const second = { ...face, newProduct: "Test cream" };
  await Promise.all([face, body, second].map(saveSkinJournalEntry));
  const revised = { ...face, newProduct: "test  SERUM", note: "Edited" };
  await saveSkinJournalEntry(revised);
  expect(await readSkinJournal()).toEqual(
    expect.arrayContaining([body, second, revised]),
  );
  expect(await readSkinJournal()).toHaveLength(3);
  await deleteSkinJournalEntry(date, "product", face);
  expect(await readSkinJournal()).toEqual([body, second]);
});
