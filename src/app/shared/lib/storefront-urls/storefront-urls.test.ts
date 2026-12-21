import { describe, expect, it } from 'vitest';
import {
  buildProductRef,
  buildPublicationPath,
  buildShopPath,
  buildShopPublicationPath,
  buildShopSlug,
  isCanonicalProductRef,
  isCanonicalShopSlug,
  isUuidIdentifier,
  replaceShopSlugInPath,
} from './storefront-urls';

describe('isUuidIdentifier', () => {
  it('detects lowercase and uppercase UUID identifiers', () => {
    expect(isUuidIdentifier('8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b')).toBe(true);
    expect(isUuidIdentifier('8F1C2B7A-3D4E-5F60-7A8B-9C0D1E2F3A4B')).toBe(true);
  });

  it('rejects malformed values, slugs and product refs', () => {
    expect(isUuidIdentifier('not-a-uuid')).toBe(false);
    expect(isUuidIdentifier('8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4')).toBe(false);
    expect(isUuidIdentifier('bazar-del-sur-b7k2m9')).toBe(false);
    expect(isUuidIdentifier('')).toBe(false);
  });
});

describe('slug and ref builders', () => {
  const identity = { slug: 'bazar-del-sur', publicId: 'b7k2m9' };

  it('builds shop slugs and product refs', () => {
    expect(buildShopSlug(identity)).toBe('bazar-del-sur-b7k2m9');
    expect(buildProductRef(identity)).toBe('bazar-del-sur-b7k2m9');
  });
});

describe('path builders', () => {
  it('encodes every path segment', () => {
    expect(buildShopPath('bazar del/sur-b7k2m9')).toBe('/shop/bazar%20del%2Fsur-b7k2m9');
    expect(buildPublicationPath('zapatillas/urbanas-p4x8q1')).toBe(
      '/publication/zapatillas%2Furbanas-p4x8q1',
    );
    expect(buildShopPublicationPath('bazar del/sur-b7k2m9', 'zapatillas/urbanas-p4x8q1')).toBe(
      '/shop/bazar%20del%2Fsur-b7k2m9/publication/zapatillas%2Furbanas-p4x8q1',
    );
  });

  it('keeps hyphens in slugs and public identifiers', () => {
    expect(buildShopPath('bazar-del-sur-b7k2m9')).toBe('/shop/bazar-del-sur-b7k2m9');
    expect(buildPublicationPath('zapatillas-urbanas-p4x8q1')).toBe(
      '/publication/zapatillas-urbanas-p4x8q1',
    );
  });
});

describe('canonical checks', () => {
  const shop = { slug: 'bazar-del-sur', publicId: 'b7k2m9' };
  const product = { slug: 'zapatillas-urbanas', publicId: 'p4x8q1' };

  it('requires exact shop slug equality', () => {
    expect(isCanonicalShopSlug('bazar-del-sur-b7k2m9', shop)).toBe(true);
    expect(isCanonicalShopSlug('bazar-viejo-b7k2m9', shop)).toBe(false);
    expect(isCanonicalShopSlug('b7k2m9', shop)).toBe(false);
    expect(isCanonicalShopSlug('', shop)).toBe(false);
  });

  it('accepts the current ref and the plain public id', () => {
    expect(isCanonicalProductRef('zapatillas-urbanas-p4x8q1', product)).toBe(true);
    expect(isCanonicalProductRef('p4x8q1', product)).toBe(true);
  });

  it('rejects previous slugs and malformed refs', () => {
    expect(isCanonicalProductRef('zapatillas-viejas-p4x8q1', product)).toBe(false);
    expect(isCanonicalProductRef('', product)).toBe(false);
  });
});

describe('replaceShopSlugInPath', () => {
  it('replaces only the shop segment and preserves the suffix', () => {
    expect(replaceShopSlugInPath('/shop/old-slug', 'bazar-del-sur-b7k2m9')).toBe(
      '/shop/bazar-del-sur-b7k2m9',
    );
    expect(
      replaceShopSlugInPath('/shop/old-slug/publication/zapatillas-p4x8q1', 'bazar-del-sur-b7k2m9'),
    ).toBe('/shop/bazar-del-sur-b7k2m9/publication/zapatillas-p4x8q1');
  });

  it('encodes the replacement slug', () => {
    expect(replaceShopSlugInPath('/shop/old/a', 'bazar del/sur-b7k2m9')).toBe(
      '/shop/bazar%20del%2Fsur-b7k2m9/a',
    );
  });

  it('preserves trailing bars and nested suffixes', () => {
    expect(replaceShopSlugInPath('/shop/old/', 'new-slug')).toBe('/shop/new-slug/');
    expect(replaceShopSlugInPath('/shop/old/a/b/c', 'new-slug')).toBe('/shop/new-slug/a/b/c');
  });

  it('leaves paths outside the shop scope unchanged', () => {
    expect(replaceShopSlugInPath('/', 'new-slug')).toBe('/');
    expect(replaceShopSlugInPath('/publication/ref', 'new-slug')).toBe('/publication/ref');
    expect(replaceShopSlugInPath('/shop', 'new-slug')).toBe('/shop');
    expect(replaceShopSlugInPath('/shop/', 'new-slug')).toBe('/shop/');
  });
});
