import type { ProductCategoryGroup } from '../group-products-by-category/group-products-by-category';

export const CATEGORY_SECTION_MAX_ROWS = 6;

export type ProductCategorySection = ProductCategoryGroup & {
  columnSpan?: number;
};

export function getCategoryMaxProductsPerSection(columns: number): number {
  return Math.max(1, columns * CATEGORY_SECTION_MAX_ROWS);
}

export function resolveCategorySplitSpan(columns: number): number {
  return columns === 6 ? 3 : columns;
}

export function splitCategoryGroup(
  group: ProductCategoryGroup,
  columns: number,
): ProductCategorySection[] {
  const limit = getCategoryMaxProductsPerSection(columns);

  if (group.products.length <= limit) {
    return [group];
  }

  const partCount = Math.ceil(group.products.length / limit);
  const baseSize = Math.floor(group.products.length / partCount);
  const remainder = group.products.length % partCount;
  const columnSpan = resolveCategorySplitSpan(columns);
  const parts: ProductCategorySection[] = [];
  let start = 0;

  for (let index = 0; index < partCount; index += 1) {
    const partSize = baseSize + (index < remainder ? 1 : 0);
    const products = group.products.slice(start, start + partSize);
    start += partSize;
    parts.push({
      ...group,
      key: `${group.key}#${String(index + 1)}`,
      name: `${group.name} (${String(index + 1)}/${String(partCount)})`,
      products,
      columnSpan,
    });
  }

  return parts;
}

export function splitCategoryGroups(
  groups: ProductCategoryGroup[],
  columns: number,
): ProductCategorySection[] {
  return groups.flatMap((group) => splitCategoryGroup(group, columns));
}
