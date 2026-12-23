import { expect, test } from "bun:test";
import type { SkinJournalEntry } from "./local-data";
import {
  matchesJournalHistory,
  recordedProductOptions,
  showsJournalTimeline,
} from "./journal-history";

const entry = (
  id: string,
  detail: Partial<SkinJournalEntry> = {},
): SkinJournalEntry => ({
  id,
  date: "2026-12-20",
  track: "product",
  area: "face",
  newProduct: "Face Serum",
  period: false,
  observations: ["dryness"],
  note: "",
  ...detail,
});
const rows = [
  entry("face"),
  entry("face-duplicate", {
    date: "2026-12-18",
    newProduct: "  FACE    SERUM ",
    observations: ["unchanged"],
  }),
  entry("body", { area: "body", newProduct: "Face Serum" }),
  entry("hair", { area: "scalp", newProduct: "Scalp Wash" }),
  entry("legacy", {
    track: undefined,
    area: undefined,
    period: true,
    newProduct: "Old Cream",
  }),
  entry("period", {
    track: "period",
    area: undefined,
    period: true,
    newProduct: "",
  }),
  entry("old-note", {
    track: undefined,
    area: undefined,
    newProduct: "",
  }),
];

test("recorded product options are normalized and category-specific", () => {
  expect(recordedProductOptions(rows, "all")).toEqual([
    { key: "face serum", label: "Face Serum" },
    { key: "old cream", label: "Old Cream" },
    { key: "scalp wash", label: "Scalp Wash" },
  ]);
  expect(recordedProductOptions(rows, "face")).toEqual([
    { key: "face serum", label: "Face Serum" },
  ]);
  expect(recordedProductOptions(rows, "body")).toEqual([
    { key: "face serum", label: "Face Serum" },
  ]);
  expect(recordedProductOptions(rows, "scalp")).toEqual([
    { key: "scalp wash", label: "Scalp Wash" },
  ]);
  expect(recordedProductOptions(rows, "unassigned")).toEqual([
    { key: "old cream", label: "Old Cream" },
  ]);
});

test("history filters preserve original rows, order and explicit neutral days", () => {
  const select = (
    category: "all" | "face" | "body" | "unassigned",
    product: string | null,
  ) =>
    rows.filter((row) =>
      matchesJournalHistory(row, "product", category, product),
    );
  expect(select("all", null).map((row) => row.id)).toEqual([
    "face",
    "face-duplicate",
    "body",
    "hair",
    "legacy",
  ]);
  expect(select("face", "face serum").map((row) => row.id)).toEqual([
    "face",
    "face-duplicate",
  ]);
  expect(select("face", "face serum")[1].observations).toEqual(["unchanged"]);
  expect(select("face", "face serum").map((row) => row.date)).toEqual([
    "2026-12-20",
    "2026-12-18",
  ]);
  expect(select("body", "face serum").map((row) => row.id)).toEqual(["body"]);
  expect(select("unassigned", "old cream").map((row) => row.id)).toEqual([
    "legacy",
  ]);
  expect(select("face", "old cream")).toHaveLength(0);
  expect(
    rows.filter((row) =>
      matchesJournalHistory(row, "all", "body", "face serum"),
    ),
  ).toEqual(rows);
  expect(
    rows
      .filter((row) =>
        matchesJournalHistory(row, "period", "face", "face serum"),
      )
      .map((row) => row.id),
  ).toEqual(["legacy", "period"]);
});

test("switching off product timelines leaves period and legacy history intact", () => {
  for (const row of rows) {
    expect(showsJournalTimeline(row, "product", true)).toBe(true);
    expect(showsJournalTimeline(row, "period", false)).toBe(true);
  }
  expect(showsJournalTimeline(rows[0], "product", false)).toBe(false);
  expect(showsJournalTimeline(rows[4], "product", false)).toBe(false);
  expect(showsJournalTimeline(rows[0], "all", false)).toBe(false);
  expect(showsJournalTimeline(rows[4], "all", false)).toBe(true);
  expect(showsJournalTimeline(rows[5], "all", false)).toBe(true);
});

test("an earlier row lacking a product name remains readable without becoming a product", () => {
  const older = {
    ...rows[6],
    newProduct: undefined,
  } as unknown as SkinJournalEntry;
  expect(matchesJournalHistory(older, "all", "all", null)).toBe(true);
  expect(matchesJournalHistory(older, "product", "all", null)).toBe(false);
  expect(recordedProductOptions([older], "all")).toEqual([]);
});
