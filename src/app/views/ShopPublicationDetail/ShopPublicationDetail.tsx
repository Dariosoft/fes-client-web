import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { PublicationDetailContent } from '../../shared/components/PublicationDetailContent/PublicationDetailContent';
import { PublicationDetailStatus } from '../../shared/components/PublicationDetailContent/PublicationDetailStatus/PublicationDetailStatus';
import { PUBLICATION_DETAIL_COPY } from '../../shared/components/PublicationDetailContent/constants';
import type { ShopOutletContext } from '../../shared/config/shop-chrome';
import {
  readCatalogReturnState,
  resolveBackHref,
} from '../../shared/lib/catalog-location/catalog-location';
import { usePublicationDetail } from '../PublicationDetail/hooks/use-publication-detail/use-publication-detail';

const BACK_LINK_CLASS =
  'inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border-2 border-border bg-card px-4 font-display text-sm font-semibold text-foreground transition-colors duration-200 ease-out hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

export function ShopPublicationDetail() {
  const { id, sellerAccountId } = useParams<{ id: string; sellerAccountId: string }>();
  const location = useLocation();
  const { state: shopState, retry: retryShop, setThemeEnabled } = useOutletContext<ShopOutletContext>();
  const { state, retry } = usePublicationDetail(id, { withShop: false });
  const from = readCatalogReturnState(location.state as unknown);
  const backHref = resolveBackHref(from, sellerAccountId ?? null);
  const isMismatch =
    state.status === 'success' && state.publication.sellerAccountId !== sellerAccountId;
  const shop = shopState.status === 'success' ? shopState.shop : null;

  useEffect(() => {
    setThemeEnabled(!isMismatch);

    return () => {
      setThemeEnabled(true);
    };
  }, [isMismatch, setThemeEnabled]);

  return (
    <section
      aria-label={PUBLICATION_DETAIL_COPY.sectionLabel}
      className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14"
    >
      <div className="flex flex-col gap-6">
        <Link to={backHref} className={BACK_LINK_CLASS}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {PUBLICATION_DETAIL_COPY.backToCatalog}
        </Link>

        {state.status === 'loading' ? <PublicationDetailStatus status="loading" /> : null}
        {state.status === 'not-found' || isMismatch ? (
          <PublicationDetailStatus status="not-found" />
        ) : null}
        {state.status === 'error' ? (
          <PublicationDetailStatus status="error" onRetry={retry} />
        ) : null}
        {state.status === 'success' && !isMismatch ? (
          <PublicationDetailContent publication={state.publication} shop={shop} />
        ) : null}
        {shopState.status === 'error' ? (
          <button
            type="button"
            onClick={retryShop}
            className="inline-flex min-h-11 w-fit cursor-pointer items-center justify-center rounded-xl bg-primary px-5 font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            Reintentar tienda
          </button>
        ) : null}
      </div>
    </section>
  );
}
