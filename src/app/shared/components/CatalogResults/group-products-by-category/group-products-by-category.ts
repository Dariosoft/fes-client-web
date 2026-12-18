import type { Publication } from '../../../api/catalog/types';
import { CATALOG_RESULTS_COPY } from '../constants';

export type ProductCategoryGroup = {
  key: string;
  name: string;
  categoryId: string | null;
  order: number | null;
  backgroundColor: string | null;
  borderColor: string | null;
  backgroundColorEnabled: boolean;
  borderColorEnabled: boolean;
  products: Publication[];
};

const UNCATEGORIZED_GROUP_KEY = 'uncategorized';

function compareGroups(first: ProductCategoryGroup, second: ProductCategoryGroup): number {
  if (first.categoryId === null) {
    return second.categoryId === null ? 0 : 1;
  }

  if (second.categoryId === null) {
    return -1;
  }

  const firstOrder = first.order ?? Number.MAX_SAFE_INTEGER;
  const secondOrder = second.order ?? Number.MAX_SAFE_INTEGER;
  if (firstOrder !== secondOrder) {
    return firstOrder - secondOrder;
  }

  return (
    first.name.localeCompare(second.name, 'es', { sensitivity: 'base' }) ||
    first.key.localeCompare(second.key)
  );
}

export function groupProductsByCategory(products: Publication[]): ProductCategoryGroup[] {
  const groupsByKey = new Map<string, ProductCategoryGroup>();

  for (const product of products) {
    const category = product.category;
    const key = category === null ? UNCATEGORIZED_GROUP_KEY : category.id;
    const group = groupsByKey.get(key);

    if (group !== undefined) {
      group.products.push(product);
      continue;
    }

    groupsByKey.set(key, {
      key,
      name: category === null ? CATALOG_RESULTS_COPY.uncategorizedGroup : category.name,
      categoryId: category === null ? null : category.id,
      order: category === null ? null : (category.order ?? null),
      backgroundColor: category === null ? null : (category.backgroundColor ?? null),
      borderColor: category === null ? null : (category.borderColor ?? null),
      backgroundColorEnabled: category === null ? true : (category.backgroundColorEnabled ?? true),
      borderColorEnabled: category === null ? true : (category.borderColorEnabled ?? true),
      products: [product],
    });
  }

  return Array.from(groupsByKey.values()).sort(compareGroups);
}
