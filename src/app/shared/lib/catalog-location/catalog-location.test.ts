import { describe, expect, it } from 'vitest';
import {
  buildCatalogHref,
  buildCatalogSearchParams,
  readCatalogReturnState,
  resolveBackHref,
} from './catalog-location';

const globalLocation = { sellerAccountId: null, name: '', page: 1, size: 24 };

describe('buildCatalogSearchParams', () => {
  it('only keeps the page for the default catalog location', () => {
    expect(
      buildCatalogSearchParams({ name: '', page: 1, size: 24 }).toString(),
    ).toBe('page=1');
  });

  it('builds the parameters in name, page and size order', () => {
    expect(
      buildCatalogSearchParams({
        name: 'mesa ratona',
        page: 3,
        size: 48,
      }).toString(),
    ).toBe('name=mesa+ratona&page=3&size=48');
  });

  it('omits an empty name and the default page size', () => {
    expect(
      buildCatalogSearchParams({ name: '', page: 2, size: 24 }).toString(),
    ).toBe('page=2');
  });
});

describe('buildCatalogHref', () => {
  it('returns the root for the default global catalog location', () => {
    expect(buildCatalogHref(globalLocation)).toBe('/');
  });

  it('builds a global query string for a search context', () => {
    expect(buildCatalogHref({ sellerAccountId: null, name: 'mesa', page: 2, size: 48 })).toBe(
      '/?name=mesa&page=2&size=48',
    );
  });

  it('includes the page even when the name is empty', () => {
    expect(buildCatalogHref({ sellerAccountId: null, name: '', page: 2, size: 24 })).toBe(
      '/?page=2',
    );
  });

  it('returns the shop path without query for the default shop location', () => {
    expect(buildCatalogHref({ sellerAccountId: 'seller-1', name: '', page: 1, size: 24 })).toBe(
      '/shop/seller-1',
    );
  });

  it('builds a shop query string when there is context to keep', () => {
    expect(
      buildCatalogHref({ sellerAccountId: 'seller-1', name: 'mesa', page: 2, size: 48 }),
    ).toBe('/shop/seller-1?name=mesa&page=2&size=48');
  });

  it('encodes the seller account id', () => {
    expect(buildCatalogHref({ sellerAccountId: 'seller/1', name: '', page: 1, size: 24 })).toBe(
      '/shop/seller%2F1',
    );
  });
});

describe('readCatalogReturnState', () => {
  it('reads a valid global from context', () => {
    expect(
      readCatalogReturnState({
        from: { sellerAccountId: null, name: '  mesa  ', page: 2, size: 48 },
      }),
    ).toEqual({ sellerAccountId: null, name: 'mesa', page: 2, size: 48 });
  });

  it('reads a valid shop from context', () => {
    expect(
      readCatalogReturnState({
        from: { sellerAccountId: 'seller-1', name: 'mesa', page: 2, size: 48 },
      }),
    ).toEqual({ sellerAccountId: 'seller-1', name: 'mesa', page: 2, size: 48 });
  });

  it('treats a missing seller account id as global scope', () => {
    expect(readCatalogReturnState({ from: { name: 'mesa', page: 1, size: 24 } })).toEqual({
      sellerAccountId: null,
      name: 'mesa',
      page: 1,
      size: 24,
    });
  });

  it('accepts the maximum page size', () => {
    expect(
      readCatalogReturnState({ from: { sellerAccountId: null, name: '', page: 1, size: 100 } }),
    ).toEqual({ sellerAccountId: null, name: '', page: 1, size: 100 });
  });

  it.each([
    undefined,
    null,
    'catalog',
    {},
    { from: null },
    { from: 'catalog' },
    { from: { name: 1, page: 1, size: 24 } },
    { from: { name: '', page: 0, size: 24 } },
    { from: { name: '', page: 1.5, size: 24 } },
    { from: { name: '', page: 1, size: 0 } },
    { from: { name: '', page: 1, size: 101 } },
    { from: { name: '', page: 1, size: 1.5 } },
    { from: { page: 1, size: 24 } },
    { from: { name: '', size: 24 } },
    { from: { name: '', page: 1 } },
    { from: { sellerAccountId: 42, name: '', page: 1, size: 24 } },
    { from: { sellerAccountId: '', name: '', page: 1, size: 24 } },
  ])('rejects an invalid state %j', (state) => {
    expect(readCatalogReturnState(state)).toBeNull();
  });
});

describe('resolveBackHref', () => {
  it('keeps the shop context when a valid from state exists', () => {
    expect(
      resolveBackHref({ sellerAccountId: 'seller-1', name: 'mesa', page: 2, size: 48 }, 'seller-2'),
    ).toBe('/shop/seller-1?name=mesa&page=2&size=48');
  });

  it('falls back to the default shop catalog without history', () => {
    expect(resolveBackHref(null, 'seller-1')).toBe('/shop/seller-1');
  });

  it('falls back to the global catalog without history', () => {
    expect(resolveBackHref(null, null)).toBe('/');
  });
});
