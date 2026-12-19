import type { PublicShop } from './types';
import { toPublicShop } from './validators';

export async function fetchPublicShop(
  url: string,
  signal?: AbortSignal,
): Promise<PublicShop | null> {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    signal,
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
