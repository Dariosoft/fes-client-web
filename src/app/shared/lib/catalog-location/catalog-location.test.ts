import { describe, expect, it } from 'vitest';
import {
  buildCatalogHref,
  buildCatalogSearchParams,
  readCatalogReturnState,
  resolveBackHref,
} from './catalog-location';

const globalLocation = { shopSlug: null, name: '', page: 1, size: 24 };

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
    expect(buildCatalogHref({ shopSlug: null, name: 'mesa', page: 2, size: 48 })).toBe(
      '/?name=mesa&page=2&size=48',
    );
  });

  it('includes the page even when the name is empty', () => {
    expect(buildCatalogHref({ shopSlug: null, name: '', page: 2, size: 24 })).toBe('/?page=2');
  });

  it('returns the shop path without query for the default shop location', () => {
    expect(
      buildCatalogHref({ shopSlug: 'bazar-del-sur-b7k2m9', name: '', page: 1, size: 24 }),
    ).toBe('/shop/bazar-del-sur-b7k2m9');
  });

  it('builds a shop query string when there is context to keep', () => {
    expect(
      buildCatalogHref({ shopSlug: 'bazar-del-sur-b7k2m9', name: 'mesa', page: 2, size: 48 }),
    ).toBe('/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48');
  });

  it('encodes the shop slug', () => {
    expect(buildCatalogHref({ shopSlug: 'bazar del/sur-b7k2m9', name: '', page: 1, size: 24 })).toBe(
      '/shop/bazar%20del%2Fsur-b7k2m9',
    );
  });
});

describe('readCatalogReturnState', () => {
  it('reads a valid global from context', () => {
    expect(
      readCatalogReturnState({
        from: { shopSlug: null, name: '  mesa  ', page: 2, size: 48 },
      }),
    ).toEqual({ shopSlug: null, name: 'mesa', page: 2, size: 48 });
  });

  it('reads a valid shop from context', () => {
    expect(
      readCatalogReturnState({
        from: { shopSlug: 'bazar-del-sur-b7k2m9', name: 'mesa', page: 2, size: 48 },
      }),
    ).toEqual({ shopSlug: 'bazar-del-sur-b7k2m9', name: 'mesa', page: 2, size: 48 });
  });

  it('treats a missing shop slug as global scope', () => {
    expect(readCatalogReturnState({ from: { name: 'mesa', page: 1, size: 24 } })).toEqual({
      shopSlug: null,
      name: 'mesa',
      page: 1,
      size: 24,
    });
  });

  it('accepts the maximum page size', () => {
    expect(
      readCatalogReturnState({ from: { shopSlug: null, name: '', page: 1, size: 100 } }),
    ).toEqual({ shopSlug: null, name: '', page: 1, size: 100 });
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
    { from: { shopSlug: 42, name: '', page: 1, size: 24 } },
    { from: { shopSlug: '', name: '', page: 1, size: 24 } },
  ])('rejects an invalid state %j', (state) => {
    expect(readCatalogReturnState(state)).toBeNull();
  });
});

describe('resolveBackHref', () => {
  it('keeps the current shop context and the valid from search state', () => {
    expect(
      resolveBackHref(
        { shopSlug: 'old-shop-a1b2c3', name: 'mesa', page: 2, size: 48 },
        'bazar-del-sur-b7k2m9',
      ),
    ).toBe('/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48');
  });

  it('returns to the global catalog with the from state when the current context is global', () => {
    expect(
      resolveBackHref(
        { shopSlug: 'bazar-del-sur-b7k2m9', name: 'mesa', page: 2, size: 48 },
        null,
      ),
    ).toBe('/?name=mesa&page=2&size=48');
  });

  it('falls back to the default shop catalog without history', () => {
    expect(resolveBackHref(null, 'bazar-del-sur-b7k2m9')).toBe('/shop/bazar-del-sur-b7k2m9');
  });

  it('falls back to the global catalog without history', () => {
    expect(resolveBackHref(null, null)).toBe('/');
  });
});
