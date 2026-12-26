import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { PublicationDetailContent } from '../../shared/components/PublicationDetailContent/PublicationDetailContent';
import { PublicationDetailStatus } from '../../shared/components/PublicationDetailContent/PublicationDetailStatus/PublicationDetailStatus';
import { PublicationShop } from '../../shared/components/PublicationDetailContent/PublicationShop/PublicationShop';
import { PUBLICATION_DETAIL_COPY } from '../../shared/components/PublicationDetailContent/constants';
import {
  readCatalogReturnState,
  resolveBackHref,
} from '../../shared/lib/catalog-location/catalog-location';
import {
  buildProductRef,
  buildPublicationPath,
  isCanonicalProductRef,
} from '../../shared/lib/storefront-urls/storefront-urls';
import { usePublicationDetail } from './hooks/use-publication-detail/use-publication-detail';

const BACK_LINK_CLASS =
  'inline-flex min-h-11 w-fit max-w-[calc(50%-0.25rem)] min-w-0 items-center gap-2 rounded-xl border-2 border-border bg-card px-4 py-2 font-display text-sm font-semibold text-card-foreground transition-colors duration-200 ease-out hover:border-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

export function PublicationDetail() {
  const { productRef } = useParams<{ productRef: string }>();
  const location = useLocation();
  const navigationState = location.state as unknown;
  const from = readCatalogReturnState(location.state as unknown);
  const backHref = resolveBackHref(from, null);
  const { state, retry } = usePublicationDetail(productRef);
  const shop = state.status === 'success' ? state.shop : null;

  if (
    state.status === 'success' &&
    productRef !== undefined &&
    !isCanonicalProductRef(productRef, state.publication)
  ) {
    return (
      <Navigate
        to={{
          pathname: buildPublicationPath(buildProductRef(state.publication)),
          search: location.search,
          hash: location.hash,
        }}
        replace
        state={navigationState}
      />
    );
  }

  return (
    <section
      aria-label={PUBLICATION_DETAIL_COPY.sectionLabel}
      className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-nowrap items-center justify-between gap-2">
          <Link to={backHref} aria-label={PUBLICATION_DETAIL_COPY.backToCatalog} className={BACK_LINK_CLASS}>
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
            <span className="flex min-w-0 flex-col">
              <span className="font-display text-base font-semibold leading-tight text-card-foreground">
                {PUBLICATION_DETAIL_COPY.catalogTitle}
              </span>
              <span className="min-w-0 truncate text-sm text-card-foreground">
                {PUBLICATION_DETAIL_COPY.backToCatalog}
              </span>
            </span>
          </Link>
          {shop !== null ? <PublicationShop shop={shop} /> : null}
        </div>

        {state.status === 'loading' ? <PublicationDetailStatus status="loading" /> : null}
        {state.status === 'not-found' ? <PublicationDetailStatus status="not-found" /> : null}
        {state.status === 'error' ? (
          <PublicationDetailStatus status="error" onRetry={retry} />
        ) : null}
        {state.status === 'success' ? (
          <PublicationDetailContent
            publication={state.publication}
            shop={state.shop}
            returnHref={backHref}
          />
        ) : null}
      </div>
    </section>
  );
}
