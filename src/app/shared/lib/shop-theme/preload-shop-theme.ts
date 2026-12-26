import { getPublicShopBySlug } from '../../api/account/get-public-shop-by-slug/get-public-shop-by-slug';
import type { PublicShop } from '../../api/account/types';

type PreloadedShop = {
  shopSlug: string;
  shop: PublicShop | null;
};

const SHOP_ROUTE_PATTERN = /^\/shop\/([^/]+)(?:\/publication\/[^/]+)?\/?$/;
const PRELOAD_TIMEOUT_MS = 4000;

let preloadedShop: PreloadedShop | null = null;

export function readShopSlugFromPath(pathname: string): string | null {
  const match = SHOP_ROUTE_PATTERN.exec(pathname);
  const encodedSlug = match?.[1];

  if (encodedSlug === undefined) {
    return null;
  }

  try {
    return decodeURIComponent(encodedSlug);
  } catch {
    return null;
  }
}

export function peekPreloadedShop(): { hit: boolean; shop: PublicShop | null } {
  if (preloadedShop === null) {
    return { hit: false, shop: null };
  }

  return { hit: true, shop: preloadedShop.shop };
}

export function peekPreloadedShopForSlug(
  shopSlug: string,
): { hit: boolean; shop: PublicShop | null } {
  if (preloadedShop === null || preloadedShop.shopSlug !== shopSlug) {
    return { hit: false, shop: null };
  }

  return { hit: true, shop: preloadedShop.shop };
}

export function clearPreloadedShop(): void {
  preloadedShop = null;
}

export async function preloadShopTheme(pathname = window.location.pathname): Promise<void> {
  preloadedShop = null;
  const shopSlug = readShopSlugFromPath(pathname);

  if (shopSlug === null) {
    return;
  }

  try {
    const signal =
      typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(PRELOAD_TIMEOUT_MS)
        : undefined;
    const shop = await getPublicShopBySlug({ shopSlug, signal });
    preloadedShop = { shopSlug, shop };
  } catch {
    preloadedShop = null;
  }
}
