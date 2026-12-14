import type { PublicShop } from '../../api/account/types';

export type Rgb = { r: number; g: number; b: number };

const HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{6})$/;
const BLACK = '#000000';
const WHITE = '#ffffff';
const BLACK_RGB: Rgb = { r: 0, g: 0, b: 0 };
const WHITE_RGB: Rgb = { r: 255, g: 255, b: 255 };
const MINIMUM_BRAND_CONTRAST = 4.5;

export function parseHexColor(value: string): Rgb | null {
  const match = HEX_COLOR_PATTERN.exec(value);

  if (match === null) {
    return null;
  }

  const hex = match[1];

  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function channelToLinear(channel: number): number {
  const normalized = channel / 255;

  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: Rgb): number {
  return (
    0.2126 * channelToLinear(color.r) +
    0.7152 * channelToLinear(color.g) +
    0.0722 * channelToLinear(color.b)
  );
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const luminanceA = relativeLuminance(a);
  const luminanceB = relativeLuminance(b);
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);

  return (lighter + 0.05) / (darker + 0.05);
}

export function deriveReadableTextColor(background: string): string {
  const backgroundRgb = parseHexColor(background) ?? BLACK_RGB;
  const blackContrast = contrastRatio(backgroundRgb, BLACK_RGB);
  const whiteContrast = contrastRatio(backgroundRgb, WHITE_RGB);

  return blackContrast >= whiteContrast ? BLACK : WHITE;
}

export function selectBrandColor(primary: string, headerBackground: string): string {
  const primaryRgb = parseHexColor(primary);
  const backgroundRgb = parseHexColor(headerBackground);

  if (
    primaryRgb !== null &&
    backgroundRgb !== null &&
    contrastRatio(primaryRgb, backgroundRgb) >= MINIMUM_BRAND_CONTRAST
  ) {
    return primary;
  }

  return deriveReadableTextColor(headerBackground);
}

export function buildShopThemeVariables(shop: PublicShop): Record<string, string> {
  return {
    '--color-header-bg': shop.headerBackground,
    '--color-header-border': shop.headerBorder,
    '--color-primary': shop.primary,
    '--color-accent': shop.accent,
    '--color-border': shop.componentBorder,
    '--color-brand': selectBrandColor(shop.primary, shop.headerBackground),
    '--color-on-header': deriveReadableTextColor(shop.headerBackground),
    '--color-on-primary': deriveReadableTextColor(shop.primary),
    '--color-on-accent': deriveReadableTextColor(shop.accent),
  };
}
