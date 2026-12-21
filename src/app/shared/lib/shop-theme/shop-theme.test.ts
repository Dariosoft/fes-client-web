import { describe, expect, it } from 'vitest';
import type { PublicShop } from '../../api/account/types';
import {
  buildShopThemeVariables,
  contrastRatio,
  deriveReadableTextColor,
  parseHexColor,
  relativeLuminance,
  selectBrandColor,
} from './shop-theme';

const shop: PublicShop = {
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

const BLACK = '#000000';
const WHITE = '#ffffff';

describe('parseHexColor', () => {
  it('parses a six digit hex color', () => {
    expect(parseHexColor('#5b544e')).toEqual({ r: 91, g: 84, b: 78 });
  });

  it('accepts uppercase digits', () => {
    expect(parseHexColor('#FFAA00')).toEqual({ r: 255, g: 170, b: 0 });
  });

  it.each(['#fff', 'fff', '#12345', '#GGGGGG', '#1234567', ''])(
    'returns null for %j',
    (value) => {
      expect(parseHexColor(value)).toBeNull();
    },
  );
});

describe('relativeLuminance', () => {
  it('is zero for black and one for white', () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 5);
  });
});

describe('contrastRatio', () => {
  it('reaches the maximum ratio for black and white', () => {
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 4);
  });

  it('is symmetric', () => {
    const a = { r: 91, g: 84, b: 78 };
    const b = { r: 248, g: 246, b: 243 };

    expect(contrastRatio(a, b)).toBeCloseTo(contrastRatio(b, a), 10);
  });
});

describe('deriveReadableTextColor', () => {
  it('uses black text on a light background', () => {
    expect(deriveReadableTextColor('#f8f6f3')).toBe(BLACK);
  });

  it('uses white text on a dark background', () => {
    expect(deriveReadableTextColor('#3f3a35')).toBe(WHITE);
  });

  it.each(['#777777', '#5b544e', '#bd7228', '#f8f6f3', '#000000', '#ffffff', '#3f3a35'])(
    'meets AA contrast on %s',
    (background) => {
      const text = parseHexColor(deriveReadableTextColor(background));
      const base = parseHexColor(background);

      expect(text).not.toBeNull();
      expect(base).not.toBeNull();
      expect(contrastRatio(text as NonNullable<typeof text>, base as NonNullable<typeof base>)).toBeGreaterThanOrEqual(
        4.5,
      );
    },
  );
});

describe('selectBrandColor', () => {
  it('uses the primary color when it reaches 4.5:1 over the header', () => {
    expect(selectBrandColor('#000000', '#ffffff')).toBe('#000000');
    expect(selectBrandColor(shop.primary, shop.headerBackground)).toBe(shop.primary);
  });

  it('falls back to the derived text color when primary is too low', () => {
    expect(selectBrandColor('#eeeeee', '#ffffff')).toBe(BLACK);
  });

  it('falls back to the derived text color for an invalid primary', () => {
    expect(selectBrandColor('not-a-color', '#ffffff')).toBe(BLACK);
  });
});

describe('buildShopThemeVariables', () => {
  it('returns the expected CSS variables', () => {
    expect(buildShopThemeVariables(shop)).toEqual({
      '--color-header-bg': '#f8f6f3',
      '--color-header-border': '#3f3a35',
      '--color-primary': '#5b544e',
      '--color-accent': '#bd7228',
      '--color-border': '#d9d3cd',
      '--color-brand': '#5b544e',
      '--color-on-header': BLACK,
      '--color-on-primary': WHITE,
      '--color-on-accent': BLACK,
    });
  });
});
