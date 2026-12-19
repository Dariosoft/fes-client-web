import { getApiBaseUrl } from '../../../config/api-base-url';
import { ACCOUNT_PATHS } from '../constants';
import { fetchPublicShop } from '../fetch-public-shop';
import type { PublicShop } from '../types';

export type GetPublicShopBySlugInput = {
  shopSlug: string;
  signal?: AbortSignal;
};

export function getPublicShopBySlug(
  input: GetPublicShopBySlugInput,
): Promise<PublicShop | null> {
  const url = `${getApiBaseUrl()}${ACCOUNT_PATHS.publicShop}/${encodeURIComponent(
    input.shopSlug,
  )}`;

  return fetchPublicShop(url, input.signal);
}
