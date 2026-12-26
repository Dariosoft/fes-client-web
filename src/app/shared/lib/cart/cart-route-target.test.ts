import { describe, expect, it } from 'vitest';
import { resolveCartRouteTarget } from './cart-route-target';

describe('resolveCartRouteTarget', () => {
  it('resolves the global catalog route as global', () => {
    expect(resolveCartRouteTarget('/')).toEqual({ mode: 'global' });
  });

  it('resolves the global publication detail as global', () => {
    expect(resolveCartRouteTarget('/publication/product-1-slug-pub-product-1')).toEqual({
      mode: 'global',
    });
  });

  it('resolves the shop route with its slug', () => {
    expect(resolveCartRouteTarget('/shop/bazar-del-sur-b7k2m9')).toEqual({
      mode: 'shop',
      shopSlug: 'bazar-del-sur-b7k2m9',
      sellerAccountId: null,
    });
  });

  it('resolves the nested shop publication detail with its slug', () => {
    expect(
      resolveCartRouteTarget('/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1'),
    ).toEqual({
      mode: 'shop',
      shopSlug: 'bazar-del-sur-b7k2m9',
      sellerAccountId: null,
    });
  });

  it('treats unknown routes as global', () => {
    expect(resolveCartRouteTarget('/unknown')).toEqual({ mode: 'global' });
    expect(resolveCartRouteTarget('/shop')).toEqual({ mode: 'global' });
    expect(resolveCartRouteTarget('')).toEqual({ mode: 'global' });
  });
});
