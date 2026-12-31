import type { Address, PublicShop } from './types';

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

export function isPublicShop(value: unknown): value is PublicShop {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    isNonEmptyString(record.sellerAccountId) &&
    isNonEmptyString(record.slug) &&
    isNonEmptyString(record.publicId) &&
    isNonEmptyString(record.name) &&
    (record.description === null || typeof record.description === 'string') &&
    isHexColor(record.headerBackground) &&
    isHexColor(record.background) &&
    isHexColor(record.primary) &&
    isHexColor(record.highlight) &&
    isHexColor(record.card) &&
    (record.logo === null || typeof record.logo === 'string')
  );
}

export function toPublicShop(value: unknown): PublicShop | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const theme =
    typeof record.theme === 'object' && record.theme !== null
      ? (record.theme as Record<string, unknown>)
      : record;

  const shop = {
    sellerAccountId: record.sellerAccountId,
    slug: record.slug,
    publicId: record.publicId,
    name: record.name,
    description: record.description,
    headerBackground: theme.headerBackground,
    background: theme.background,
    primary: theme.primary,
    highlight: theme.highlight,
    card: theme.card,
    logo: record.logoUrl ?? record.logo ?? null,
  };

  return isPublicShop(shop) ? shop : null;
}

function isAddressLabel(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export function isAddress(value: unknown): value is Address {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    isNonEmptyString(record.id) &&
    isAddressLabel(record.label) &&
    isNonEmptyString(record.street) &&
    isNonEmptyString(record.number) &&
    isNonEmptyString(record.locality) &&
    isNonEmptyString(record.postalCode) &&
    isNonEmptyString(record.province)
  );
}
