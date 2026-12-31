import { getApiBaseUrl } from '../../../config/api-base-url';
import { isRecord, throwAccountError } from '../account-http';
import { ACCOUNT_PATHS } from '../constants';
import type { Address } from '../types';
import { isAddress } from '../validators';

function extractAddressItems(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) {
    return payload as unknown[];
  }

  if (isRecord(payload) && Array.isArray(payload.items)) {
    return payload.items as unknown[];
  }

  return null;
}

export async function getAddresses(): Promise<Address[]> {
  const response = await fetch(`${getApiBaseUrl()}${ACCOUNT_PATHS.addresses}`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  });

  if (!response.ok) {
    await throwAccountError(response);
  }

  const payload: unknown = await response.json();
  const items = extractAddressItems(payload);

  if (items === null || !items.every(isAddress)) {
    throw new Error('Addresses response shape is invalid');
  }

  return items;
}
