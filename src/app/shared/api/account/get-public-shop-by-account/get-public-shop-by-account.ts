import { getApiBaseUrl } from '../../../config/api-base-url';
import { ACCOUNT_PATHS } from '../constants';
import { fetchPublicShop } from '../fetch-public-shop';
import type { PublicShop } from '../types';

export type GetPublicShopByAccountInput = {
  sellerAccountId: string;
  signal?: AbortSignal;
};

export function getPublicShopByAccount(
  input: GetPublicShopByAccountInput,
): Promise<PublicShop | null> {
  const url = `${getApiBaseUrl()}${ACCOUNT_PATHS.publicShopByAccount}/${encodeURIComponent(
    input.sellerAccountId,
  )}`;

  return fetchPublicShop(url, input.signal);
}
