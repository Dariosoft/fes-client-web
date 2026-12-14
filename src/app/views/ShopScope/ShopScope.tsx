import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useOutletContext, useParams } from 'react-router-dom';
import type {
  LayoutOutletContext,
  ShopChrome,
  ShopOutletContext,
} from '../../shared/config/shop-chrome';
import { useShop } from './hooks/use-shop/use-shop';

export function ShopScope() {
  const { sellerAccountId } = useParams<{ sellerAccountId: string }>();
  const { state, retry } = useShop(sellerAccountId);
  const { setShopChrome } = useOutletContext<LayoutOutletContext>();
  const [themeEnabled, setThemeEnabled] = useState(true);
  const currentSellerAccountId = useRef(sellerAccountId);

  useEffect(() => {
    if (currentSellerAccountId.current === sellerAccountId) {
      return;
    }

    currentSellerAccountId.current = sellerAccountId;
    setThemeEnabled(true);
  }, [sellerAccountId]);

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

  return <Outlet context={outletContext} />;
}
