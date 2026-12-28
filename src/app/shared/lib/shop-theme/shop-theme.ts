import type { PublicShop } from '../../api/account/types';

export type Rgb = { r: number; g: number; b: number };

const HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{6})$/;
const DARK_TEXT = '#111111';
const WHITE = '#ffffff';
const DARK_TEXT_RGB: Rgb = { r: 17, g: 17, b: 17 };
const WHITE_RGB: Rgb = { r: 255, g: 255, b: 255 };
const MINIMUM_READABLE_CONTRAST = 4.5;
const POPUP_LIGHTEN_AMOUNT = 0.35;
const POPUP_DIFFERENCE_MIN_RATIO = 1.05;
const POPUP_FALLBACK_DARKEN_AMOUNT = 0.08;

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
  const backgroundRgb = parseHexColor(background) ?? DARK_TEXT_RGB;
  const darkContrast = contrastRatio(backgroundRgb, DARK_TEXT_RGB);
  const whiteContrast = contrastRatio(backgroundRgb, WHITE_RGB);

  return darkContrast >= whiteContrast ? DARK_TEXT : WHITE;
}

function rgbToHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
    .join('')}`;
}

function mixColors(colorA: string, colorB: string, amount: number): string {
  const rgbA = parseHexColor(colorA) ?? DARK_TEXT_RGB;
  const rgbB = parseHexColor(colorB) ?? DARK_TEXT_RGB;

  return rgbToHex({
    r: rgbA.r + (rgbB.r - rgbA.r) * amount,
    g: rgbA.g + (rgbB.g - rgbA.g) * amount,
    b: rgbA.b + (rgbB.b - rgbA.b) * amount,
  });
}

export function derivePopupBackground(background: string): string {
  const lighter = mixColors(background, WHITE, POPUP_LIGHTEN_AMOUNT);
  const baseRgb = parseHexColor(background) ?? DARK_TEXT_RGB;
  const lighterRgb = parseHexColor(lighter) ?? DARK_TEXT_RGB;

  if (contrastRatio(baseRgb, lighterRgb) >= POPUP_DIFFERENCE_MIN_RATIO) {
    return lighter;
  }

  return mixColors(background, DARK_TEXT, POPUP_FALLBACK_DARKEN_AMOUNT);
}

export function deriveMutedTextColor(
  background: string,
  foreground = deriveReadableTextColor(background),
): string {
  let result = foreground;
  const backgroundRgb = parseHexColor(background) ?? DARK_TEXT_RGB;
  const steps = 20;

  for (let step = 1; step <= steps; step += 1) {
    const candidate = mixColors(foreground, background, step / steps);
    const candidateRgb = parseHexColor(candidate) ?? DARK_TEXT_RGB;

    if (contrastRatio(candidateRgb, backgroundRgb) < MINIMUM_READABLE_CONTRAST) {
      break;
    }
    result = candidate;
  }

  return result;
}

export function buildShopThemeVariables(shop: PublicShop): Record<string, string> {
  const popup = derivePopupBackground(shop.background);

  return {
    '--color-header-bg': shop.headerBackground,
    '--color-on-header': deriveReadableTextColor(shop.headerBackground),
    '--color-background': shop.background,
    '--color-foreground': deriveReadableTextColor(shop.background),
    '--color-muted-foreground': deriveMutedTextColor(shop.background),
    '--color-popup': popup,
    '--color-popup-foreground': deriveReadableTextColor(popup),
    '--color-popup-muted-foreground': deriveMutedTextColor(popup),
    '--color-card': shop.card,
    '--color-card-foreground': deriveReadableTextColor(shop.card),
    '--color-card-muted-foreground': deriveMutedTextColor(shop.card),
    '--color-primary': shop.primary,
    '--color-on-primary': deriveReadableTextColor(shop.primary),
    '--color-highlight': shop.highlight,
    '--color-on-highlight': deriveReadableTextColor(shop.highlight),
    '--color-border': shop.primary,
  };
}
