import { useMemo, useState, type CSSProperties } from 'react';
import { Outlet } from 'react-router-dom';
import { AccountSession } from '../../shared/components/AccountSession/ui/AccountSession';
import { CartButton } from '../../shared/components/Cart/ui/CartButton';
import { CartProvider } from '../../shared/components/Cart/ui/CartProvider';
import { CartSidebar } from '../../shared/components/Cart/ui/CartSidebar';
import type { LayoutOutletContext, ShopChrome } from '../../shared/config/shop-chrome';
import { peekPreloadedShop } from '../../shared/lib/shop-theme/preload-shop-theme';
import { buildShopThemeVariables } from '../../shared/lib/shop-theme/shop-theme';
import { ProductSearch } from './ProductSearch/ProductSearch';

const DEFAULT_BRAND_NAME = 'Friendly E-Shop';
const INITIAL_CHROME: ShopChrome = { shop: null, themeEnabled: true };

export function Layout() {
  const [chrome, setChrome] = useState<ShopChrome>(() => {
    const preloaded = peekPreloadedShop();

    return preloaded.hit && preloaded.shop !== null
      ? { shop: preloaded.shop, themeEnabled: true }
      : INITIAL_CHROME;
  });
  const [brokenLogoUrl, setBrokenLogoUrl] = useState<string | null>(null);
  const outletContext = useMemo<LayoutOutletContext>(() => ({ setShopChrome: setChrome }), []);
  const brandName = chrome.shop?.name ?? DEFAULT_BRAND_NAME;
  const themeVariables =
    chrome.shop !== null && chrome.themeEnabled
      ? (buildShopThemeVariables(chrome.shop) as CSSProperties)
      : undefined;
  const logoUrl = chrome.shop?.logo ?? null;
  const logoSrc = logoUrl !== null && brokenLogoUrl !== logoUrl ? logoUrl : '/favicon.svg';

  function handleLogoError() {
    if (logoUrl !== null) {
      setBrokenLogoUrl(logoUrl);
    }
  }

  return (
    <CartProvider currentShop={chrome.shop}>
      <div
        style={themeVariables}
        className="min-h-dvh bg-background font-sans text-foreground"
      >
        <header className="sticky top-0 z-50 grid grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_auto] items-center gap-x-1.5 gap-y-3 border-b-2 border-highlight bg-header-bg px-4 py-3 text-on-header sm:grid-cols-[auto_minmax(0,auto)_minmax(0,1fr)] sm:grid-rows-[auto] md:px-8">
          <div className="col-start-2 row-start-1 flex min-w-0 items-center gap-2 sm:col-start-2 sm:gap-3">
            <img
              className="size-11 min-w-0 shrink-0 rounded-full border-2 border-highlight object-cover"
              src={logoSrc}
              alt=""
              aria-hidden="true"
              onError={handleLogoError}
            />
            <p className="min-w-0 truncate font-display text-sm font-semibold tracking-tight text-on-header sm:text-lg">
              {brandName}
            </p>
          </div>

          <AccountSession />

          <div className="contents sm:col-start-3 sm:row-start-1 sm:flex sm:min-w-0 sm:items-center sm:justify-end sm:gap-3">
            <CartButton />

            <div className="col-span-3 row-start-2 w-full min-w-0 sm:w-full sm:max-w-md">
              <ProductSearch />
            </div>
          </div>
        </header>

        <main>
          <Outlet context={outletContext} />
        </main>

        <CartSidebar />
      </div>
    </CartProvider>
  );
}
