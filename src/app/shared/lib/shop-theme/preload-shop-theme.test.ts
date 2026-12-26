import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicShopBySlug } from '../../api/account/get-public-shop-by-slug/get-public-shop-by-slug';
import type { PublicShop } from '../../api/account/types';
import {
  clearPreloadedShop,
  peekPreloadedShop,
  peekPreloadedShopForSlug,
  preloadShopTheme,
  readShopSlugFromPath,
} from './preload-shop-theme';

vi.mock('../../api/account/get-public-shop-by-slug/get-public-shop-by-slug');

const getPublicShopMock = vi.mocked(getPublicShopBySlug);

const shop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  background: '#3f3a35',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#d9d3cd',
  logo: null,
};

describe('preloadShopTheme', () => {
  beforeEach(() => {
    getPublicShopMock.mockReset();
    clearPreloadedShop();
  });

  afterEach(() => {
    clearPreloadedShop();
  });

  it.each([
    ['/shop/bazar-del-sur-b7k2m9', 'bazar-del-sur-b7k2m9'],
    ['/shop/bazar-del-sur-b7k2m9/publication/product-1', 'bazar-del-sur-b7k2m9'],
    ['/shop/bazar%2Fdel%20sur-b7k2m9', 'bazar/del sur-b7k2m9'],
  ])('extracts the shop slug from %s', (pathname, expected) => {
    expect(readShopSlugFromPath(pathname)).toBe(expected);
  });

  it.each(['/', '/publication/product-1', '/shop', '/shop/abc/unknown'])(
    'ignores non-shop routes %s',
    (pathname) => {
      expect(readShopSlugFromPath(pathname)).toBeNull();
    },
  );

  it('preloads the shop for the current shop route before rendering', async () => {
    getPublicShopMock.mockResolvedValue(shop);

    await preloadShopTheme('/shop/bazar-del-sur-b7k2m9');

    expect(getPublicShopMock).toHaveBeenCalledWith({
      shopSlug: 'bazar-del-sur-b7k2m9',
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    expect(peekPreloadedShop()).toEqual({ hit: true, shop });
    expect(peekPreloadedShopForSlug('bazar-del-sur-b7k2m9')).toEqual({ hit: true, shop });
    expect(peekPreloadedShopForSlug('otra-tienda')).toEqual({ hit: false, shop: null });
  });

  it('stores a not-found result for the shop route', async () => {
    getPublicShopMock.mockResolvedValue(null);

    await preloadShopTheme('/shop/missing-tienda');

    expect(peekPreloadedShopForSlug('missing-tienda')).toEqual({ hit: true, shop: null });
  });

  it('does not preload on global routes', async () => {
    await preloadShopTheme('/');

    expect(getPublicShopMock).not.toHaveBeenCalled();
    expect(peekPreloadedShop()).toEqual({ hit: false, shop: null });
  });

  it('falls back silently when the preload request fails', async () => {
    getPublicShopMock.mockRejectedValue(new Error('network down'));

    await expect(preloadShopTheme('/shop/bazar-del-sur-b7k2m9')).resolves.toBeUndefined();
    expect(peekPreloadedShop()).toEqual({ hit: false, shop: null });
  });
});
