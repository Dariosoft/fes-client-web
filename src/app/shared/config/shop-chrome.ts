import type { PublicShop } from '../api/account/types';
import { isPublicShop } from '../api/account/validators';

export const AUTH_SHOP_CHROME_STATE_KEY = 'shopChrome';

export type ShopState =
  | { status: 'loading'; shop: null }
  | { status: 'not-found'; shop: null }
  | { status: 'error'; shop: null; error: Error }
  | { status: 'success'; shop: PublicShop };

export type ShopChrome = {
  shop: PublicShop | null;
  themeEnabled: boolean;
};

export type LayoutOutletContext = {
  setShopChrome: (chrome: ShopChrome) => void;
};

export type ShopOutletContext = {
  state: ShopState;
  retry: () => void;
  setThemeEnabled: (enabled: boolean) => void;
};

export function readAuthShopChrome(state: unknown): ShopChrome | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const chrome = (state as Record<string, unknown>)[AUTH_SHOP_CHROME_STATE_KEY];
  if (typeof chrome !== 'object' || chrome === null) {
    return null;
  }

  const record = chrome as Record<string, unknown>;
  if (!isPublicShop(record.shop) || typeof record.themeEnabled !== 'boolean') {
    return null;
  }

  return { shop: record.shop, themeEnabled: record.themeEnabled };
}
