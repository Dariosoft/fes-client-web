import { getApiBaseUrl } from '../../../config/api-base-url';
import { ACCOUNT_PATHS } from '../constants';
import type { PublicShop } from '../types';

export type GetPublicShopInput = {
  sellerAccountId: string;
  signal?: AbortSignal;
};

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}

function toPublicShop(value: unknown): PublicShop | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const theme = typeof record.theme === 'object' && record.theme !== null
    ? (record.theme as Record<string, unknown>)
    : record;
  const logo = record.logoUrl ?? record.logo ?? null;

  if (
    typeof record.name !== 'string' ||
    record.name === '' ||
    !(record.description === null || typeof record.description === 'string') ||
    !isHexColor(theme.headerBackground) ||
    !isHexColor(theme.headerBorder) ||
    !isHexColor(theme.primary) ||
    !isHexColor(theme.accent) ||
    !isHexColor(theme.componentBorder) ||
    !(logo === null || typeof logo === 'string')
  ) {
    return null;
  }

  return {
    name: record.name,
    description: record.description,
    headerBackground: theme.headerBackground,
    headerBorder: theme.headerBorder,
    primary: theme.primary,
    accent: theme.accent,
    componentBorder: theme.componentBorder,
    logo,
  };
}

export async function getPublicShop(input: GetPublicShopInput): Promise<PublicShop | null> {
  const url = `${getApiBaseUrl()}${ACCOUNT_PATHS.publicShop}/${encodeURIComponent(
    input.sellerAccountId,
  )}`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    signal: input.signal,
  });

  if (response.status === 404 || response.status === 400) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Shop request failed with status ${String(response.status)}`);
  }

  const payload: unknown = await response.json();
  const shop = toPublicShop(payload);

  if (shop === null) {
    throw new Error('Shop response shape is invalid');
  }

  return shop;
}
