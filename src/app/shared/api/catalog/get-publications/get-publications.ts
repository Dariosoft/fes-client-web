import { getApiBaseUrl } from '../../../config/api-base-url';
import { CATALOG_PATHS, CATALOG_QUERY_PARAMS } from '../constants';
import type {
  ProductImage,
  Publication,
  PublicationCategory,
  PublicationsResponse,
} from '../types';

export type GetPublicationsInput = {
  sellerAccountId?: string;
  name: string;
  page: number;
  size: number;
  signal?: AbortSignal;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCount(value: unknown, minimum: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum;
}

function isProductImage(value: unknown): value is ProductImage {
  return isRecord(value) && typeof value.id === 'string' && typeof value.url === 'string';
}

function isCategoryOrder(value: unknown): boolean {
  return (
    value === undefined ||
    (typeof value === 'number' && Number.isInteger(value) && value >= 0)
  );
}

function isCategoryColor(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value))
  );
}

function isCategoryFlag(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'boolean';
}

function isPublicationCategory(value: unknown): value is PublicationCategory {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id !== '' &&
    typeof value.name === 'string' &&
    value.name !== '' &&
    isCategoryOrder(value.order) &&
    isCategoryColor(value.backgroundColor) &&
    isCategoryColor(value.borderColor) &&
    isCategoryFlag(value.backgroundColorEnabled) &&
    isCategoryFlag(value.borderColorEnabled)
  );
}

function isCategory(value: unknown): value is PublicationCategory | null {
  return value === null || isPublicationCategory(value);
}

function isPublication(value: unknown): value is Publication {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    typeof value.currency === 'string' &&
    value.currency !== '' &&
    (value.stock === null || typeof value.stock === 'number') &&
    isCategory(value.category) &&
    Array.isArray(value.images) &&
    value.images.every(isProductImage)
  );
}

function isPublicationsResponse(value: unknown): value is PublicationsResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isPublication) &&
    isCount(value.page, 1) &&
    isCount(value.size, 1) &&
    isCount(value.totalItems, 0) &&
    isCount(value.totalPages, 0) &&
    (value.hasCategories === undefined || typeof value.hasCategories === 'boolean')
  );
}

export async function getPublications(
  input: GetPublicationsInput,
): Promise<PublicationsResponse> {
  const url = new URL(`${getApiBaseUrl()}${CATALOG_PATHS.publication}`);

  if (input.sellerAccountId !== undefined && input.sellerAccountId !== '') {
    url.searchParams.set(CATALOG_QUERY_PARAMS.sellerAccountId, input.sellerAccountId);
  }

  if (input.name !== '') {
    url.searchParams.set(CATALOG_QUERY_PARAMS.name, input.name);
  }

  url.searchParams.set(CATALOG_QUERY_PARAMS.page, String(input.page));
  url.searchParams.set(CATALOG_QUERY_PARAMS.size, String(input.size));

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    signal: input.signal,
  });

  if (!response.ok) {
    throw new Error(`Catalog request failed with status ${String(response.status)}`);
  }

  const payload: unknown = await response.json();

  if (!isPublicationsResponse(payload)) {
    throw new Error('Catalog response shape is invalid');
  }

  return payload;
}
