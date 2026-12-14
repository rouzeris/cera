import { expect, test } from "bun:test";
import { createConvexCatalogSearch } from "@/catalog/convex";
import { searchCatalogFixture } from "@/catalog/fixture";
import { resolveCatalogSuggestionsState } from "./use-catalog-suggestions";

test("does not carry a failed query into new input during debounce", () => {
  const failedQuery = { isError: true, isFetching: false };

  expect(
    resolveCatalogSuggestionsState("new query", "failed query", failedQuery),
  ).toEqual({ status: "loading", suggestions: [] });
  expect(
    resolveCatalogSuggestionsState("failed query", "failed query", failedQuery),
  ).toEqual({ status: "error", suggestions: [] });
});

test("fixture matches normalized word prefixes, not arbitrary substrings", async () => {
  expect(await searchCatalogFixture("L’Oré")).toMatchObject([
    { brand: "L'Oréal" },
  ]);
  expect(await searchCatalogFixture("Hydrating Fac")).toMatchObject([
    { brand: "CeraVe" },
  ]);
  expect(await searchCatalogFixture("erav")).toEqual([]);
  expect(await searchCatalogFixture("...")).toEqual([]);
});

test("missing catalog configuration disables autocomplete without blocking local entry", () => {
  expect(createConvexCatalogSearch(undefined)).toBeNull();
  expect(createConvexCatalogSearch(" ")).toBeNull();
});
