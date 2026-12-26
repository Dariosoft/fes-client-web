import { describe, expect, it } from 'vitest';
import type { PublicShop } from '../../api/account/types';
import {
  buildShopThemeVariables,
  contrastRatio,
  deriveMutedTextColor,
  derivePopupBackground,
  deriveReadableTextColor,
  parseHexColor,
  relativeLuminance,
} from './shop-theme';

const shop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: 'Artículos para el hogar.',
  headerBackground: '#f8f6f3',
  background: '#3f3a35',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#d9d3cd',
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

describe('derivePopupBackground', () => {
  it('derives a lighter popup background from a dark base background', () => {
    const popup = derivePopupBackground('#3f3a35');

    expect(popup).not.toBe('#3f3a35');
    expect(relativeLuminance(parseHexColor(popup) as NonNullable<ReturnType<typeof parseHexColor>>)).toBeGreaterThan(
      relativeLuminance(parseHexColor('#3f3a35') as NonNullable<ReturnType<typeof parseHexColor>>),
    );
  });

  it('keeps a distinct popup background for very light base backgrounds', () => {
    expect(derivePopupBackground('#ffffff')).not.toBe('#ffffff');
  });
});

describe('deriveMutedTextColor', () => {
  it.each(['#ffffff', '#3f3a35', '#bd7228', '#123456'])(
    'keeps at least 4.5:1 contrast on %s',
    (background) => {
      const muted = parseHexColor(deriveMutedTextColor(background));
      const base = parseHexColor(background);

      expect(muted).not.toBeNull();
      expect(base).not.toBeNull();
      expect(
        contrastRatio(muted as NonNullable<typeof muted>, base as NonNullable<typeof base>),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});

describe('buildShopThemeVariables', () => {
  it('returns the expected CSS variables with derived surface contrast', () => {
    const popup = derivePopupBackground(shop.background);

    expect(buildShopThemeVariables(shop)).toEqual({
      '--color-header-bg': shop.headerBackground,
      '--color-on-header': BLACK,
      '--color-background': shop.background,
      '--color-foreground': WHITE,
      '--color-muted-foreground': deriveMutedTextColor(shop.background),
      '--color-popup': popup,
      '--color-popup-foreground': deriveReadableTextColor(popup),
      '--color-popup-muted-foreground': deriveMutedTextColor(popup),
      '--color-card': shop.card,
      '--color-card-foreground': deriveReadableTextColor(shop.card),
      '--color-card-muted-foreground': deriveMutedTextColor(shop.card),
      '--color-primary': shop.primary,
      '--color-on-primary': WHITE,
      '--color-highlight': shop.highlight,
      '--color-on-highlight': BLACK,
      '--color-border': shop.primary,
    });
  });
});
