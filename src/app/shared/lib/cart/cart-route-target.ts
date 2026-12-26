import { matchPath } from 'react-router-dom';
import type { CartRouteTarget } from './cart-types';

const SHOP_DETAIL_PATH = '/shop/:shopSlug/publication/:productRef';
const SHOP_PATH = '/shop/:shopSlug';

function readShopSlug(pathname: string): string | null {
  const detailMatch = matchPath(SHOP_DETAIL_PATH, pathname);

  if (detailMatch !== null) {
    return detailMatch.params.shopSlug ?? null;
  }

  return matchPath(SHOP_PATH, pathname)?.params.shopSlug ?? null;
}

export function resolveCartRouteTarget(pathname: string): CartRouteTarget {
  const shopSlug = readShopSlug(pathname);

  if (shopSlug !== null) {
    return { mode: 'shop', shopSlug, sellerAccountId: null };
  }

  return { mode: 'global' };
}
