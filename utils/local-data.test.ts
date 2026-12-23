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
  updateProduct,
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

test("updates one product without recreating it or changing routine order", async () => {
  const { products } = await createProduct({
    product: { name: "Typo", brand: "Brand", category: "toner" },
    imageUri: "file:///original.jpg",
    times: ["morning", "evening"],
  });
  const [original] = products;
  const { products: both } = await createProduct({
    product: { name: "Other", brand: "Brand" },
    times: ["morning"],
  });
  await updateProduct({
    id: original.id,
    product: { name: "Corrected", brand: "Brand" },
    times: ["morning"],
  });
  expect(await readProducts()).toEqual([
    { ...original, name: "Corrected" },
    both[1],
  ]);
  expect(await readRoutineConfig()).toEqual({
    morning: [original.id, both[1].id],
    evening: [],
  });
  await removeProduct(original.id);
  await expect(
    updateProduct({
      id: original.id,
      product: { name: "Stale edit", brand: "Brand" },
    }),
  ).rejects.toThrow("Product no longer exists");
  expect(await readProducts()).toEqual([both[1]]);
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

test("migrates both stores once and preserves combined entries and repeated observations", async () => {
  const old = {
    date: "2026-03-10",
    period: true,
    newProduct: "Serum",
    observations: ["dryness" as const],
    note: "original",
  };
  const period = { ...old, newProduct: "", track: "period" as const };
  const product = {
    ...old,
    period: false,
    track: "product" as const,
    area: "face" as const,
  };
  storage.set(localDataKeys.skinJournal, JSON.stringify([old]));
  storage.set(
    localDataKeys.skinJournalTracks,
    JSON.stringify([period, product]),
  );
  const migrated = await readSkinJournal();
  expect(await readSkinJournal()).toEqual(migrated);
  expect(migrated[0]).toMatchObject(old);
  await Promise.all(
    [period, product, { ...period, date: "2026-03-11" }].map(
      saveSkinJournalEntry,
    ),
  );
  const all = await readSkinJournal();
  expect(new Set(all.map((e) => e.id)).size).toBe(6);
  expect(all[0].date).toBe("2026-03-11");
  await saveSkinJournalEntry({
    ...migrated[2],
    note: " edited ",
    newProduct: "Cream",
  });
  await deleteSkinJournalEntry(migrated[1].id);
  const remaining = await readSkinJournal();
  expect(remaining).toHaveLength(5);
  expect(remaining).toContainEqual({
    ...migrated[2],
    note: "edited",
    newProduct: "Cream",
  });
  expect(remaining).toContainEqual(migrated[0]);
  expect(remaining).not.toContainEqual(migrated[1]);
  await clearLocalData();
  expect(await readSkinJournal()).toEqual([]);
});

test("preserves symptom names from the earlier tester journal", async () => {
  const entry = {
    date: "2026-12-21",
    track: "product",
    observations: ["itching", "scalpFlaking", "dryHair"],
    period: false,
    newProduct: "Shampoo",
    area: "scalp",
    note: "old tester",
  };
  storage.set(localDataKeys.skinJournalTracks, JSON.stringify([entry]));
  const [migrated] = await readSkinJournal();
  expect(migrated).toMatchObject({
    ...entry,
    observations: ["itch", "flaking", "dryHair"],
  });
  expect(await readSkinJournal()).toEqual([migrated]);
  await saveSkinJournalEntry({ ...migrated, note: "edited" });
  expect(await readSkinJournal()).toEqual([{ ...migrated, note: "edited" }]);
});
