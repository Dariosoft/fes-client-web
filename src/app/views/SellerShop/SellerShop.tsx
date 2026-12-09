import { useEffect } from 'react';
import { Navigate, useOutletContext, useParams } from 'react-router-dom';
import { CatalogResults } from '../../shared/components/CatalogResults/CatalogResults';
import type { LayoutOutletContext } from '../../shared/config/shop-chrome';
import { ShopStatus } from './components/ShopStatus/ShopStatus';
import { SELLER_SHOP_COPY } from './constants';
import { useShop } from './hooks/use-shop/use-shop';

export function SellerShop() {
  const { sellerAccountId } = useParams<{ sellerAccountId: string }>();
  const { state, retry } = useShop(sellerAccountId);
  const { setShopName } = useOutletContext<LayoutOutletContext>();
  const shopName = state.status === 'success' ? state.shop.name : null;

  useEffect(() => {
    setShopName(shopName);

    return () => {
      setShopName(null);
    };
  }, [shopName, setShopName]);

  if (state.status === 'not-found') {
    return <Navigate to="/" replace />;
  }

  return (
    <section
      aria-label={SELLER_SHOP_COPY.sectionLabel}
      className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14"
    >
      {state.status === 'loading' ? <ShopStatus status="loading" /> : null}
      {state.status === 'error' ? <ShopStatus status="error" onRetry={retry} /> : null}
      {state.status === 'success' ? (
        <CatalogResults
          sellerAccountId={sellerAccountId}
          emptyCatalog={SELLER_SHOP_COPY.emptyCatalog}
        />
      ) : null}
    </section>
  );
}
