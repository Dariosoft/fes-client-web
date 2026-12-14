import { useMemo, useState, type CSSProperties } from 'react';
import { Outlet } from 'react-router-dom';
import { AccountSession } from '../../shared/components/AccountSession/ui/AccountSession';
import type { LayoutOutletContext, ShopChrome } from '../../shared/config/shop-chrome';
import { buildShopThemeVariables } from '../../shared/lib/shop-theme/shop-theme';
import { ProductSearch } from './ProductSearch/ProductSearch';

const DEFAULT_BRAND_NAME = 'Friendly E-Shop';
const INITIAL_CHROME: ShopChrome = { shop: null, themeEnabled: true };

export function Layout() {
  const [chrome, setChrome] = useState<ShopChrome>(INITIAL_CHROME);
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
    <div
      style={themeVariables}
      className="min-h-dvh bg-background font-sans text-foreground"
    >
      <header className="sticky top-0 z-50 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-center gap-x-3 gap-y-3 border-b-4 border-header-border bg-header-bg px-4 py-3 text-on-header sm:flex sm:flex-wrap sm:items-center sm:justify-between md:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:order-1 sm:gap-3">
          <img
            className="size-11 min-w-0 shrink-0 rounded-full border-2 border-current object-cover"
            src={logoSrc}
            alt=""
            aria-hidden="true"
            onError={handleLogoError}
          />
          <p className="min-w-0 truncate font-display text-sm font-semibold tracking-tight text-brand sm:text-lg">
            {brandName}
          </p>
        </div>

        <div className="min-w-0 justify-self-end sm:order-3 sm:max-w-md">
          <AccountSession />
        </div>

        <div className="col-span-2 w-full min-w-0 sm:order-2 sm:col-auto sm:w-auto sm:max-w-md sm:flex-1">
          <ProductSearch />
        </div>
      </header>

      <main>
        <Outlet context={outletContext} />
      </main>
    </div>
  );
}
