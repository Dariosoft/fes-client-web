import { describe, expect, it } from 'vitest';
import type { Publication, PublicationCategory } from '../../../api/catalog/types';
import { groupProductsByCategory } from './group-products-by-category';

function buildProduct(
  id: string,
  category: PublicationCategory | null,
  name = `Producto ${id}`,
): Publication {
  return {
    id,
    slug: `${id}-slug`,
    publicId: `pub-${id}`,
    name,
    price: 1000,
    currency: 'ARS',
    stock: 1,
    category,
    images: [],
  };
}

describe('groupProductsByCategory', () => {
  it('groups by category id and sorts groups alphabetically when no order is present', () => {
    const products = [
      buildProduct('1', { id: 'cat-zapatillas', name: 'Zapatillas' }),
      buildProduct('2', { id: 'cat-accesorios', name: 'accesorios' }),
      buildProduct('3', { id: 'cat-bolsos', name: 'Bolsos' }),
    ];

    expect(groupProductsByCategory(products).map((group) => group.name)).toEqual([
      'accesorios',
      'Bolsos',
      'Zapatillas',
    ]);
  });

  it('sorts groups by their stored category order and keeps uncategorized last', () => {
    const products = [
      buildProduct('1', { id: 'cat-zapatillas', name: 'Zapatillas', order: 1 }),
      buildProduct('2', { id: 'cat-accesorios', name: 'Accesorios', order: 3 }),
      buildProduct('3', { id: 'cat-bolsos', name: 'Bolsos', order: 2 }),
      buildProduct('4', null),
    ];

    expect(groupProductsByCategory(products).map((group) => group.name)).toEqual([
      'Zapatillas',
      'Bolsos',
      'Accesorios',
      'Sin categoria',
    ]);
  });

  it('keeps the category colors and order in the group', () => {
    const groups = groupProductsByCategory([
      buildProduct('1', {
        id: 'cat-1',
        name: 'Calzado',
        order: 2,
        backgroundColor: '#ffffff',
        borderColor: '#123456',
      }),
    ]);

    expect(groups[0]).toMatchObject({
      order: 2,
      backgroundColor: '#ffffff',
      borderColor: '#123456',
      backgroundColorEnabled: true,
      borderColorEnabled: true,
    });
  });

  it('merges products with the same category id and preserves the input order', () => {
    const first = buildProduct('1', { id: 'cat-1', name: 'Calzado' });
    const second = buildProduct('2', { id: 'cat-1', name: 'Calzado' });
    const third = buildProduct('3', { id: 'cat-2', name: 'Accesorios' });

    const [calzado] = groupProductsByCategory([first, second, third]).filter(
      (group) => group.key === 'cat-1',
    );

    expect(calzado?.products.map((product) => product.id)).toEqual(['1', '2']);
    expect(calzado?.categoryId).toBe('cat-1');
  });

  it('places products without category under Sin categoria at the end', () => {
    const products = [
      buildProduct('1', null),
      buildProduct('2', { id: 'cat-bolsos', name: 'Bolsos' }),
      buildProduct('3', { id: 'cat-accesorios', name: 'Accesorios' }),
      buildProduct('4', null),
    ];

    const groups = groupProductsByCategory(products);

    expect(groups.map((group) => group.name)).toEqual([
      'Accesorios',
      'Bolsos',
      'Sin categoria',
    ]);
    expect(groups.at(-1)).toMatchObject({
      key: 'uncategorized',
      categoryId: null,
    });
    expect(groups.at(-1)?.products.map((product) => product.id)).toEqual(['1', '4']);
  });

  it('returns a single Sin categoria group when all products are uncategorized', () => {
    const products = [buildProduct('1', null), buildProduct('2', null)];

    const groups = groupProductsByCategory(products);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      key: 'uncategorized',
      name: 'Sin categoria',
      categoryId: null,
    });
  });

  it('does not create the Sin categoria group when all products are categorized', () => {
    const products = [
      buildProduct('1', { id: 'cat-1', name: 'Calzado' }),
      buildProduct('2', { id: 'cat-2', name: 'Bolsos' }),
    ];

    const groups = groupProductsByCategory(products);

    expect(groups.map((group) => group.name)).toEqual(['Bolsos', 'Calzado']);
    expect(groups.some((group) => group.key === 'uncategorized')).toBe(false);
  });

  it('does not create empty groups', () => {
    const groups = groupProductsByCategory([
      buildProduct('1', { id: 'cat-1', name: 'Calzado' }),
      buildProduct('2', null),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups.every((group) => group.products.length > 0)).toBe(true);
  });

  it('returns no groups for an empty product list', () => {
    expect(groupProductsByCategory([])).toEqual([]);
  });

  it('does not mutate the input array or products', () => {
    const products = [
      buildProduct('1', { id: 'cat-1', name: 'Calzado' }),
      buildProduct('2', null),
    ];
    const snapshot = structuredClone(products);

    const groups = groupProductsByCategory(products);

    expect(products).toEqual(snapshot);
    expect(groups.every((group) => group.products !== products)).toBe(true);
  });
});
