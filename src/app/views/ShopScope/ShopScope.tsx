import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom';
import type {
  LayoutOutletContext,
  ShopChrome,
  ShopOutletContext,
} from '../../shared/config/shop-chrome';
import {
  buildShopSlug,
  replaceShopSlugInPath,
} from '../../shared/lib/storefront-urls/storefront-urls';
import { useShop } from './hooks/use-shop/use-shop';

export function ShopScope() {
  const { shopSlug } = useParams<{ shopSlug: string }>();
  const location = useLocation();
  const navigationState = location.state as unknown;
  const { state, retry } = useShop(shopSlug);
  const { setShopChrome } = useOutletContext<LayoutOutletContext>();
  const [themeEnabled, setThemeEnabled] = useState(true);
  const currentShopSlug = useRef(shopSlug);

  useEffect(() => {
    if (currentShopSlug.current === shopSlug) {
      return;
    }

    currentShopSlug.current = shopSlug;
    setThemeEnabled(true);
  }, [shopSlug]);

  const shop = state.status === 'success' ? state.shop : null;
  const chrome = useMemo<ShopChrome>(() => ({ shop, themeEnabled }), [shop, themeEnabled]);

  useEffect(() => {
    setShopChrome(chrome);

    return () => {
      setShopChrome({ shop: null, themeEnabled: true });
    };
  }, [chrome, setShopChrome]);

  const outletContext = useMemo<ShopOutletContext>(
    () => ({ state, retry, setThemeEnabled }),
    [state, retry],
  );

  const canonicalShopSlug = state.status === 'success' ? buildShopSlug(state.shop) : null;

  if (state.status === 'not-found') {
    return <Navigate to="/" replace />;
  }

  if (canonicalShopSlug !== null && shopSlug !== canonicalShopSlug) {
    return (
      <Navigate
        to={{
          pathname: replaceShopSlugInPath(location.pathname, canonicalShopSlug),
          search: location.search,
          hash: location.hash,
        }}
        replace
        state={navigationState}
      />
    );
  }

  return <Outlet context={outletContext} />;
}
