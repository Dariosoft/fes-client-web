import type { PublicShop } from '../api/account/types';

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
