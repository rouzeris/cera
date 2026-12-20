export const productAreas = ["face", "body", "scalp"] as const;
export type ProductArea = (typeof productAreas)[number];
export type ProductAreaFilter = ProductArea | "unassigned";

export function productAreaKey(area?: ProductArea): ProductAreaFilter {
  return area && productAreas.includes(area) ? area : "unassigned";
}

export function cosmeticNameKey(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
