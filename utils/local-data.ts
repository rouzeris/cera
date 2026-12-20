import {
  cosmeticNameKey,
  productAreaKey,
  type ProductArea,
} from "@/utils/product-area";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  deleteAllProductImages,
  deleteProductImage,
  persistProductImage,
} from "@/utils/product-image";

export type Frequency =
  | { type: "daily" }
  | { type: "interval"; days: number }
  | { type: "weekly"; daysOfWeek: number[] };

export type Product = {
  id: string;
  name: string;
  brand: string;
  openedAt?: string;
  endDate?: string;
  periodAfterOpening?: number;
  expirationDate?: string;
  category?: string;
  area?: ProductArea;
  image?: string;
  frequency?: Frequency;
};

export type TimeOfDay = "morning" | "evening";

export type RoutineConfig = {
  morning: string[];
  evening: string[];
};

export type RoutineHistory = Record<
  string,
  { morning: string[]; evening: string[] }
>;

export const localDataKeys = {
  state: "local_data_v1",
  legacyCosmetics: "cosmetics_shelf",
  legacyRoutineConfig: "routine_config",
  routineHistory: "routine_history",
  skinJournal: "skin_journal_v1",
  skinJournalTracks: "skin_journal_tracks_v1",
} as const;

export const localDataQueryKeys = {
  cosmetics: ["cosmetics"] as const,
  routineConfig: ["routineConfig"] as const,
  routineHistory: ["routineHistory"] as const,
  skinJournal: ["skinJournal"] as const,
};

type LocalData = {
  version: 1;
  products: Product[];
  routineConfig: RoutineConfig;
};

const emptyRoutineConfig = (): RoutineConfig => ({ morning: [], evening: [] });
let operations = Promise.resolve();

function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const result = operations.then(operation, operation);
  operations = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

async function load(): Promise<LocalData> {
  const stored = await AsyncStorage.getItem(localDataKeys.state);
  if (stored) return JSON.parse(stored) as LocalData;

  const [products, routineConfig] = await Promise.all([
    AsyncStorage.getItem(localDataKeys.legacyCosmetics),
    AsyncStorage.getItem(localDataKeys.legacyRoutineConfig),
  ]);
  const migrated: LocalData = {
    version: 1,
    products: products ? (JSON.parse(products) as Product[]) : [],
    routineConfig: routineConfig
      ? (JSON.parse(routineConfig) as RoutineConfig)
      : emptyRoutineConfig(),
  };
  await save(migrated);
  return migrated;
}

const save = (data: LocalData) =>
  AsyncStorage.setItem(localDataKeys.state, JSON.stringify(data));

async function loadRoutineHistory(): Promise<RoutineHistory> {
  const stored = await AsyncStorage.getItem(localDataKeys.routineHistory);
  return stored ? (JSON.parse(stored) as RoutineHistory) : {};
}

export const readProducts = () =>
  serialized(async () => (await load()).products);

export const readRoutineConfig = () =>
  serialized(async () => (await load()).routineConfig);

export const readRoutineHistory = () => serialized(loadRoutineHistory);

export const skinObservations = ["dryness", "redness", "breakouts"] as const;
export type SkinObservation = (typeof skinObservations)[number];
export type SkinJournalTrack = "period" | "product";
export type SkinJournalEntry = {
  date: string;
  // Older entries combined both contexts and intentionally have no track.
  track?: SkinJournalTrack;
  observations: SkinObservation[];
  period: boolean;
  newProduct: string;
  area?: ProductArea;
  note: string;
};

type SkinJournalStorageKey =
  | typeof localDataKeys.skinJournal
  | typeof localDataKeys.skinJournalTracks;
const journalStorageKey = (track?: SkinJournalTrack): SkinJournalStorageKey =>
  track ? localDataKeys.skinJournalTracks : localDataKeys.skinJournal;

async function loadSkinJournal(
  key: SkinJournalStorageKey,
): Promise<SkinJournalEntry[]> {
  const stored = await AsyncStorage.getItem(key);
  if (!stored) return [];
  const entries: unknown = JSON.parse(stored);
  if (!Array.isArray(entries)) throw new Error("Invalid skin journal");
  return entries as SkinJournalEntry[];
}

async function loadAllSkinJournal() {
  const [legacy, tracked] = await Promise.all([
    loadSkinJournal(localDataKeys.skinJournal),
    loadSkinJournal(localDataKeys.skinJournalTracks),
  ]);
  return [...legacy, ...tracked].sort((a, b) => b.date.localeCompare(a.date));
}

export const readSkinJournal = () => serialized(loadAllSkinJournal);

function writeSkinJournal(
  key: SkinJournalStorageKey,
  entries: SkinJournalEntry[],
) {
  return AsyncStorage.setItem(key, JSON.stringify(entries));
}

export function skinJournalEntryKey(
  entry: Pick<SkinJournalEntry, "date" | "track" | "area" | "newProduct">,
) {
  return JSON.stringify([
    entry.date,
    entry.track ?? null,
    ...(entry.track === "product"
      ? [productAreaKey(entry.area), cosmeticNameKey(entry.newProduct)]
      : []),
  ]);
}

export function saveSkinJournalEntry(entry: SkinJournalEntry) {
  return serialized(async () => {
    const key = journalStorageKey(entry.track);
    const current = await loadSkinJournal(key);
    const updated = [
      ...current.filter(
        (saved) => skinJournalEntryKey(saved) !== skinJournalEntryKey(entry),
      ),
      {
        ...entry,
        newProduct: entry.newProduct.trim(),
        note: entry.note.trim(),
      },
    ].sort((a, b) => b.date.localeCompare(a.date));
    await writeSkinJournal(key, updated);
    return loadAllSkinJournal();
  });
}

export function deleteSkinJournalEntry(
  date: string,
  track?: SkinJournalTrack,
  product?: Pick<SkinJournalEntry, "newProduct" | "area">,
) {
  if (track === "product" && !product) {
    return Promise.reject(new Error("Missing cosmetic entry identity"));
  }
  return serialized(async () => {
    const key = journalStorageKey(track);
    const updated = (await loadSkinJournal(key)).filter(
      (entry) =>
        skinJournalEntryKey(entry) !==
        skinJournalEntryKey({ date, track, newProduct: "", ...product }),
    );
    await writeSkinJournal(key, updated);
    return loadAllSkinJournal();
  });
}

export type CreateProductInput = {
  product: Omit<Product, "id" | "image">;
  imageUri?: string;
  times: TimeOfDay[];
};

/**
 * Product ids double as image filenames, so a collision would clobber another
 * product's photo. Ids only have to be unique on this device, so we check the
 * list we already loaded instead of pulling in a UUID dependency.
 */
function uniqueProductId(existing: Product[]) {
  const taken = new Set(existing.map((product) => product.id));
  let id: string;
  do {
    id = Math.random().toString(36).slice(2, 11);
  } while (taken.has(id));
  return id;
}

export function createProduct({
  product: productInput,
  imageUri,
  times,
}: CreateProductInput) {
  return serialized(async () => {
    const current = await load();
    const id = uniqueProductId(current.products);
    let image: string | undefined;

    try {
      image = imageUri ? persistProductImage(imageUri, id) : undefined;
      const product: Product = { ...productInput, id, image };
      const updated: LocalData = {
        version: 1,
        products: [...current.products, product],
        routineConfig: {
          morning: times.includes("morning")
            ? [...current.routineConfig.morning, id]
            : current.routineConfig.morning,
          evening: times.includes("evening")
            ? [...current.routineConfig.evening, id]
            : current.routineConfig.evening,
        },
      };

      await save(updated);
      return updated;
    } catch (error) {
      deleteProductImage(image);
      throw error;
    }
  });
}

export function setProductArea(productId: string, area?: ProductArea) {
  return serialized(async () => {
    const current = await load();
    const updated = {
      ...current,
      products: current.products.map((product) =>
        product.id === productId ? { ...product, area } : product,
      ),
    };
    await save(updated);
    return updated.products;
  });
}

export function removeProduct(productId: string) {
  return serialized(async () => {
    const current = await load();
    const removed = current.products.find(
      (product) => product.id === productId,
    );
    const updated: LocalData = {
      version: 1,
      products: current.products.filter((product) => product.id !== productId),
      routineConfig: {
        morning: current.routineConfig.morning.filter((id) => id !== productId),
        evening: current.routineConfig.evening.filter((id) => id !== productId),
      },
    };

    await save(updated);
    deleteProductImage(removed?.image);
    return updated;
  });
}

export function toggleRoutineCompletion({
  date,
  timeOfDay,
  productId,
}: {
  date: string;
  timeOfDay: TimeOfDay;
  productId: string;
}) {
  return serialized(async () => {
    const current = await loadRoutineHistory();
    const day = current[date] ?? { morning: [], evening: [] };
    const completed = day[timeOfDay];
    const updated: RoutineHistory = {
      ...current,
      [date]: {
        ...day,
        [timeOfDay]: completed.includes(productId)
          ? completed.filter((id) => id !== productId)
          : [...completed, productId],
      },
    };

    await AsyncStorage.setItem(
      localDataKeys.routineHistory,
      JSON.stringify(updated),
    );
    return updated;
  });
}

export function clearLocalData() {
  return serialized(async () => {
    // Images first: if the directory cannot be removed we leave the records
    // alone rather than orphaning the user's photos on disk. All-or-nothing
    // keeps "delete all my data" retryable and the UI truthful.
    deleteAllProductImages();
    await AsyncStorage.multiRemove(Object.values(localDataKeys));
  });
}
