import { useOutletContext } from 'react-router-dom';
import { CatalogResults } from '../../shared/components/CatalogResults/CatalogResults';
import type { ShopOutletContext } from '../../shared/config/shop-chrome';
import { buildShopSlug } from '../../shared/lib/storefront-urls/storefront-urls';
import { ShopDescription } from './components/ShopDescription/ShopDescription';
import { ShopStatus } from './components/ShopStatus/ShopStatus';
import { SELLER_SHOP_COPY } from './constants';

export function SellerShop() {
  const { state, retry } = useOutletContext<ShopOutletContext>();

  return (
    <section
      aria-label={SELLER_SHOP_COPY.sectionLabel}
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 md:px-8 md:py-14"
    >
      {state.status === 'loading' ? <ShopStatus status="loading" /> : null}
      {state.status === 'error' ? <ShopStatus status="error" onRetry={retry} /> : null}
      {state.status === 'success' ? (
        <>
          <CatalogResults
            sellerAccountId={state.shop.sellerAccountId}
            shopSlug={buildShopSlug(state.shop)}
            shop={state.shop}
            emptyCatalog={SELLER_SHOP_COPY.emptyCatalog}
          />
          <ShopDescription description={state.shop.description} />
        </>
      ) : null}
    </section>
  );
}
