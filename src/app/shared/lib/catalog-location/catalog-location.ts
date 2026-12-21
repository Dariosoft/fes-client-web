import {
  CATALOG_MAX_PAGE_SIZE,
  CATALOG_PAGE_SIZE,
  CATALOG_SEARCH_PARAMS,
  normalizeCatalogSearchTerm,
} from '../../config/catalog-search';
import { buildShopPath } from '../storefront-urls/storefront-urls';

export type CatalogSearchQuery = {
  name: string;
  page: number;
  size: number;
};

export type CatalogLocation = CatalogSearchQuery & {
  shopSlug: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSafePage(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;
}

function isSafeSize(value: unknown): value is number {
  return isSafePage(value) && value <= CATALOG_MAX_PAGE_SIZE;
}

function isDefaultCatalogLocation(location: CatalogSearchQuery): boolean {
  return location.name === '' && location.page === 1 && location.size === CATALOG_PAGE_SIZE;
}

export function buildCatalogSearchParams(location: CatalogSearchQuery): URLSearchParams {
  const params = new URLSearchParams();

  if (location.name !== '') {
    params.set(CATALOG_SEARCH_PARAMS.name, location.name);
  }

  params.set(CATALOG_SEARCH_PARAMS.page, String(location.page));

  if (location.size !== CATALOG_PAGE_SIZE) {
    params.set(CATALOG_SEARCH_PARAMS.size, String(location.size));
  }

  return params;
}

function buildCatalogPath(shopSlug: string | null): string {
  return shopSlug === null ? '/' : buildShopPath(shopSlug);
}

export function buildCatalogHref(location: CatalogLocation): string {
  const path = buildCatalogPath(location.shopSlug);

  if (isDefaultCatalogLocation(location)) {
    return path;
  }

  return `${path}?${buildCatalogSearchParams(location).toString()}`;
}

function readShopSlug(value: unknown): string | null | undefined {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value === 'string' && value !== '') {
    return value;
  }

  return undefined;
}

export function readCatalogReturnState(state: unknown): CatalogLocation | null {
  if (!isRecord(state) || !isRecord(state.from)) {
    return null;
  }

  const { shopSlug, name, page, size } = state.from;
  const validatedShopSlug = readShopSlug(shopSlug);

  if (
    validatedShopSlug === undefined ||
    typeof name !== 'string' ||
    !isSafePage(page) ||
    !isSafeSize(size)
  ) {
    return null;
  }

  return {
    shopSlug: validatedShopSlug,
    name: normalizeCatalogSearchTerm(name),
    page,
    size,
  };
}

export function resolveBackHref(
  from: CatalogLocation | null,
  shopSlug: string | null,
): string {
  if (from === null) {
    return buildCatalogHref({
      shopSlug,
      name: '',
      page: 1,
      size: CATALOG_PAGE_SIZE,
    });
  }

  return buildCatalogHref({
    shopSlug,
    name: from.name,
    page: from.page,
    size: from.size,
  });
}
