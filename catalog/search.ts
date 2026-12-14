import { createConvexCatalogSearch } from "@/catalog/convex";
import { searchCatalogFixture } from "@/catalog/fixture";

export const searchCatalog =
  process.env.EXPO_PUBLIC_CATALOG_FIXTURE === "true"
    ? searchCatalogFixture
    : createConvexCatalogSearch(process.env.EXPO_PUBLIC_CONVEX_URL);
