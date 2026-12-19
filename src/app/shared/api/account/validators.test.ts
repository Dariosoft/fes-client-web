import { describe, expect, it } from 'vitest';
import { isPublicShop, toPublicShop } from './validators';

const validShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: 'Artículos para el hogar.',
  headerBackground: '#f8f6f3',
  headerBorder: '#3f3a35',
  primary: '#5b544e',
  accent: '#bd7228',
  componentBorder: '#d9d3cd',
  logo: null,
};

describe('isPublicShop', () => {
  it('accepts a complete shop', () => {
    expect(isPublicShop(validShop)).toBe(true);
  });

  it.each([
    ['sellerAccountId', undefined],
    ['sellerAccountId', ''],
    ['sellerAccountId', 42],
    ['slug', undefined],
    ['slug', ''],
    ['slug', null],
    ['publicId', undefined],
    ['publicId', ''],
    ['publicId', 42],
  ])('rejects %s when it is %s', (field, value) => {
    expect(isPublicShop({ ...validShop, [field]: value })).toBe(false);
  });

  it('rejects a non-object value', () => {
    expect(isPublicShop(null)).toBe(false);
    expect(isPublicShop('shop')).toBe(false);
  });
});

describe('toPublicShop', () => {
  it('normalizes the nested theme and logoUrl shape', () => {
    expect(
      toPublicShop({
        sellerAccountId: validShop.sellerAccountId,
        slug: validShop.slug,
        publicId: validShop.publicId,
        name: validShop.name,
        description: validShop.description,
        theme: {
          headerBackground: validShop.headerBackground,
          headerBorder: validShop.headerBorder,
          primary: validShop.primary,
          accent: validShop.accent,
          componentBorder: validShop.componentBorder,
        },
        logoUrl: 'https://cdn.friendly-e-shop.test/logo.webp',
      }),
    ).toEqual({
      ...validShop,
      logo: 'https://cdn.friendly-e-shop.test/logo.webp',
    });
  });

  it.each(['sellerAccountId', 'slug', 'publicId'] as const)(
    'returns null when %s is missing',
    (field) => {
      const shopWithoutField: Record<string, unknown> = { ...validShop };
      delete shopWithoutField[field];

      expect(toPublicShop(shopWithoutField)).toBeNull();
    },
  );

  it.each(['sellerAccountId', 'slug', 'publicId'] as const)(
    'returns null when %s is empty',
    (field) => {
      expect(toPublicShop({ ...validShop, [field]: '' })).toBeNull();
    },
  );

  it.each(['sellerAccountId', 'slug', 'publicId'] as const)(
    'returns null when %s has the wrong type',
    (field) => {
      expect(toPublicShop({ ...validShop, [field]: 42 })).toBeNull();
    },
  );

  it('returns null for a non-object value', () => {
    expect(toPublicShop(null)).toBeNull();
  });
});
