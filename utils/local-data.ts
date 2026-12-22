import { type ProductArea } from "@/utils/product-area";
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
export const areaSymptoms = {
  face: [...skinObservations, "irritation", "stinging", "tightness"],
  body: ["dryness", "redness", "itch", "irritation"],
  scalp: ["itch", "redness", "flaking", "oilyRoots", "dryHair"],
} as const;
export type SkinObservation =
  | (typeof areaSymptoms)[ProductArea][number]
  | "unchanged";
export type SkinJournalTrack = "period" | "product";
export type SkinJournalEntry = {
  id: string;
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

// Keep both on-device collections readable, including combined v1 entries.
async function loadAllSkinJournal() {
  const ids = new Set<string>();
  const entries: SkinJournalEntry[] = [];
  for (const key of [
    localDataKeys.skinJournal,
    localDataKeys.skinJournalTracks,
  ]) {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) continue;
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows)) throw new Error("Invalid skin journal");
    let changed = false;
    for (const row of rows) {
      if (!row.id || ids.has(row.id)) {
        row.id = freshId(ids);
        changed = true;
      }
      // Earlier tester builds used longer names for these two symptoms.
      // Keep those observations readable and editable in the new journal.
      if (
        Array.isArray(row.observations) &&
        row.observations.some(
          (o: string) => o === "itching" || o === "scalpFlaking",
        )
      ) {
        row.observations = [
          ...new Set(
            row.observations.map((o: string) =>
              o === "itching" ? "itch" : o === "scalpFlaking" ? "flaking" : o,
            ),
          ),
        ];
        changed = true;
      }
      ids.add(row.id);
      entries.push(row);
    }
    if (changed) await AsyncStorage.setItem(key, JSON.stringify(rows));
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

export const readSkinJournal = () => serialized(loadAllSkinJournal);

async function persistJournal(
  key: SkinJournalStorageKey,
  entries: SkinJournalEntry[],
) {
  await AsyncStorage.setItem(
    key,
    JSON.stringify(entries.filter((e) => journalStorageKey(e.track) === key)),
  );
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

export type JournalDraft = Omit<SkinJournalEntry, "id"> & { id?: string };

export function saveSkinJournalEntry(entry: JournalDraft) {
  return serialized(async () => {
    const entries = await loadAllSkinJournal();
    const saved = {
      ...entry,
      id: entry.id ?? freshId(new Set(entries.map((e) => e.id))),
      note: entry.note.trim(),
      newProduct: entry.newProduct.trim(),
    };
    if (entry.id) {
      const index = entries.findIndex(
        (e) => e.id === entry.id && e.track === entry.track,
      );
      if (index < 0) throw new Error("Journal entry no longer exists");
      entries[index] = saved;
    } else entries.unshift(saved);
    return persistJournal(journalStorageKey(entry.track), entries);
  });
}

export function deleteSkinJournalEntry(id: string) {
  return serialized(async () => {
    const entries = await loadAllSkinJournal();
    const target = entries.find((e) => e.id === id);
    if (!target) return entries;
    return persistJournal(
      journalStorageKey(target.track),
      entries.filter((e) => e.id !== id),
    );
  });
}

export type CreateProductInput = {
  product: Omit<Product, "id" | "image">;
  imageUri?: string;
  times: TimeOfDay[];
};

export type UpdateProductInput = {
  id: string;
  product: Pick<
    Product,
    | "name"
    | "area"
    | "brand"
    | "openedAt"
    | "periodAfterOpening"
    | "frequency"
    | "endDate"
  >;
  replacementImageUri?: string;
  times?: TimeOfDay[];
};

/**
 * Product ids double as image filenames, so a collision would clobber another
 * product's photo. Ids only have to be unique on this device, so we check the
 * list we already loaded instead of pulling in a UUID dependency.
 */
function uniqueProductId(existing: Product[]) {
  return freshId(new Set(existing.map((product) => product.id)));
}
function freshId(taken: Set<string>) {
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

export function updateProduct({
  id,
  product: fields,
  replacementImageUri,
  times,
}: UpdateProductInput) {
  return serialized(async () => {
    const current = await load();
    const product = current.products.find((item) => item.id === id);
    if (!product) throw new Error("Product no longer exists");

    const assign = (time: TimeOfDay) => {
      const ids = current.routineConfig[time];
      if (!times) return ids;
      if (!times.includes(time)) return ids.filter((entry) => entry !== id);
      return ids.includes(id) ? ids : [...ids, id];
    };

    let replacement: string | undefined;
    try {
      if (replacementImageUri && replacementImageUri !== product.image) {
        // Save the new photo separately until the record update succeeds.
        replacement = persistProductImage(
          replacementImageUri,
          `${id}-${uniqueProductId(current.products)}`,
        );
      }
      const updated: LocalData = {
        ...current,
        products: current.products.map((item) =>
          item.id === id
            ? { ...item, ...fields, image: replacement ?? item.image }
            : item,
        ),
        routineConfig: {
          morning: assign("morning"),
          evening: assign("evening"),
        },
      };
      await save(updated);
      if (replacement && replacement !== product.image) {
        deleteProductImage(product.image);
      }
      return updated;
    } catch (error) {
      if (replacement && replacement !== product.image) {
        deleteProductImage(replacement);
      }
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
