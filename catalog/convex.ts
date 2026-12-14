import { ConvexReactClient } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { CatalogSearch } from "./types";

export function createConvexCatalogSearch(
  url: string | undefined,
): CatalogSearch | null {
  if (!url?.trim()) return null;
  const client = new ConvexReactClient(url.trim());

  return async (query) =>
    (await client.query(api.catalog.search, { query })).map(
      ({ _id, ...suggestion }) => ({ id: _id, ...suggestion }),
    );
}
