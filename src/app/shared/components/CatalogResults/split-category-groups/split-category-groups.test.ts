import { describe, expect, it } from 'vitest';
import type { Publication } from '../../../api/catalog/types';
import type { ProductCategoryGroup } from '../group-products-by-category/group-products-by-category';
import {
  getCategoryMaxProductsPerSection,
  resolveCategorySplitSpan,
  splitCategoryGroup,
  splitCategoryGroups,
} from './split-category-groups';

function buildProduct(index: number): Publication {
  return {
    id: `product-${String(index)}`,
    slug: `product-${String(index)}-slug`,
    publicId: `pub-${String(index)}`,
    name: `Producto ${String(index)}`,
    price: 1000 + index,
    currency: 'ARS',
    stock: 1,
    category: { id: 'cat', name: 'Calzado' },
    images: [],
  };
}

function buildGroup(count: number): ProductCategoryGroup {
  return {
    key: 'cat',
    name: 'Calzado',
    categoryId: 'cat',
    order: 1,
    backgroundColor: null,
    borderColor: null,
    backgroundColorEnabled: true,
    borderColorEnabled: true,
    products: Array.from({ length: count }, (_value, index) => buildProduct(index + 1)),
  };
}

describe('getCategoryMaxProductsPerSection', () => {
  it('scales the limit with the responsive column count', () => {
    expect(getCategoryMaxProductsPerSection(2)).toBe(12);
    expect(getCategoryMaxProductsPerSection(3)).toBe(18);
    expect(getCategoryMaxProductsPerSection(6)).toBe(36);
  });
});

describe('resolveCategorySplitSpan', () => {
  it('uses half of the six columns and full width on smaller screens', () => {
    expect(resolveCategorySplitSpan(6)).toBe(3);
    expect(resolveCategorySplitSpan(3)).toBe(3);
    expect(resolveCategorySplitSpan(2)).toBe(2);
  });
});

describe('splitCategoryGroup', () => {
  it('keeps small groups as a single section', () => {
    const group = buildGroup(3);

    expect(splitCategoryGroup(group, 6)).toEqual([group]);
  });

  it('splits large groups into balanced ordered half-width sections', () => {
    const parts = splitCategoryGroup(buildGroup(57), 6);

    expect(parts).toHaveLength(2);
    expect(parts.map((part) => part.name)).toEqual(['Calzado (1/2)', 'Calzado (2/2)']);
    expect(parts.map((part) => part.key)).toEqual(['cat#1', 'cat#2']);
    expect(parts.map((part) => part.columnSpan)).toEqual([3, 3]);
    expect(parts.map((part) => part.products.length)).toEqual([29, 28]);
    expect(parts.flatMap((part) => part.products.map((product) => product.id))).toEqual(
      buildGroup(57).products.map((product) => product.id),
    );
  });

  it('distributes products evenly across three sections', () => {
    const parts = splitCategoryGroup(buildGroup(100), 6);

    expect(parts.map((part) => part.name)).toEqual([
      'Calzado (1/3)',
      'Calzado (2/3)',
      'Calzado (3/3)',
    ]);
    expect(parts.map((part) => part.products.length)).toEqual([34, 33, 33]);
    expect(parts.map((part) => part.columnSpan)).toEqual([3, 3, 3]);
  });

  it('splits large groups on smaller screens and keeps the full width', () => {
    const parts = splitCategoryGroup(buildGroup(14), 2);

    expect(parts.map((part) => part.products.length)).toEqual([7, 7]);
    expect(parts.map((part) => part.columnSpan)).toEqual([2, 2]);
  });
});

describe('splitCategoryGroups', () => {
  it('preserves group order while splitting only large groups', () => {
    const groups = [
      { ...buildGroup(2), key: 'a', name: 'A' },
      { ...buildGroup(40), key: 'b', name: 'B' },
      { ...buildGroup(1), key: 'c', name: 'C' },
    ];
    const result = splitCategoryGroups(groups, 6);

    expect(result.map((group) => group.name)).toEqual(['A', 'B (1/2)', 'B (2/2)', 'C']);
  });
});
