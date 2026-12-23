import type { SkinJournalEntry } from "./local-data";
import {
  cosmeticNameKey,
  productAreaKey,
  type ProductAreaFilter,
} from "./product-area";

export type JournalHistoryFilter = "all" | "period" | "product";
export type JournalCategoryFilter = ProductAreaFilter | "all";

function recordedProductKey(entry: SkinJournalEntry) {
  return typeof entry.newProduct === "string"
    ? cosmeticNameKey(entry.newProduct)
    : "";
}

export function isProductHistoryEntry(entry: SkinJournalEntry) {
  return (
    entry.track === "product" || (!entry.track && !!recordedProductKey(entry))
  );
}

function isPeriodHistoryEntry(entry: SkinJournalEntry) {
  return entry.track === "period" || (!entry.track && entry.period);
}

// Filter the recorded area, not the current contents of the shelf. An old
// observation without a recorded area remains uncategorized.
export function matchesProductCategory(
  entry: SkinJournalEntry,
  category: JournalCategoryFilter,
) {
  return (
    isProductHistoryEntry(entry) &&
    (category === "all" || productAreaKey(entry.area) === category)
  );
}

export function recordedProductOptions(
  entries: readonly SkinJournalEntry[],
  category: JournalCategoryFilter,
) {
  const names = new Map<string, string>();
  for (const entry of entries) {
    if (!matchesProductCategory(entry, category)) continue;
    const key = recordedProductKey(entry);
    if (key && !names.has(key)) {
      names.set(key, entry.newProduct.trim().replace(/\s+/g, " "));
    }
  }
  return Array.from(names, ([key, label]) => ({ key, label })).sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

export function matchesJournalHistory(
  entry: SkinJournalEntry,
  filter: JournalHistoryFilter,
  category: JournalCategoryFilter,
  product: string | null,
) {
  if (filter === "all") return true;
  if (filter === "period") return isPeriodHistoryEntry(entry);
  return (
    matchesProductCategory(entry, category) &&
    (product === null || recordedProductKey(entry) === product)
  );
}

export function showsJournalTimeline(
  entry: SkinJournalEntry,
  filter: JournalHistoryFilter,
  showProductTimelines: boolean,
) {
  // A combined legacy entry still belongs to the period history, while its
  // product timeline is hidden in the Products view when switched off.
  return (
    showProductTimelines ||
    filter === "period" ||
    !isProductHistoryEntry(entry) ||
    (filter === "all" && isPeriodHistoryEntry(entry))
  );
}
