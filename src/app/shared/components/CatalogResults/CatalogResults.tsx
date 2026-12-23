import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { PublicShop } from '../../api/account/types';
import type { Publication } from '../../api/catalog/types';
import {
  buildCatalogSearchParams,
  type CatalogLocation,
} from '../../lib/catalog-location/catalog-location';
import { readCatalogSearch } from '../../lib/catalog-location/read-catalog-search';
import { CatalogToolbar } from './CatalogToolbar/CatalogToolbar';
import { ProductCategoryGroups } from './ProductCategoryGroups/ProductCategoryGroups';
import { ProductGrid } from './ProductGrid/ProductGrid';
import { ProductGridStatus } from './ProductGridStatus/ProductGridStatus';
import type { CatalogEmptyCopy } from './constants';
import { groupProductsByCategory } from './group-products-by-category/group-products-by-category';
import { usePublications } from './hooks/use-publications/use-publications';
import type { PublicationsState } from './hooks/use-publications/use-publications';

type CatalogResultsProps = {
  sellerAccountId?: string;
  shopSlug?: string;
  shop?: PublicShop | null;
  emptyCatalog: CatalogEmptyCopy;
};

type CatalogContent =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'empty'; searchTerm: string }
  | { kind: 'grid'; products: Publication[]; totalPages: number; hasCategories: boolean };

function resolveContent(
  state: PublicationsState,
  searchTerm: string,
  shouldShowLoading: boolean,
): CatalogContent {
  if (shouldShowLoading || state.status === 'loading') {
    return { kind: 'loading' };
  }

  if (state.status === 'error') {
    return { kind: 'error' };
  }

  if (state.data.totalItems === 0) {
    return { kind: 'empty', searchTerm };
  }

  const hasCategories =
    state.data.hasCategories ??
    state.data.items.some((product) => product.category !== null);

  return {
    kind: 'grid',
    products: state.data.items,
    totalPages: state.data.totalPages,
    hasCategories,
  };
}

export function CatalogResults({
  sellerAccountId,
  shopSlug,
  shop = null,
  emptyCatalog,
}: CatalogResultsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { name, page, size, shouldCanonicalizeSearch } = readCatalogSearch(searchParams);
  const { state, retry } = usePublications({ sellerAccountId, name, page, size });
  const totalPages = state.status === 'success' ? state.data.totalPages : 0;
  const isPageOutOfRange =
    state.status === 'success' && (totalPages === 0 ? page > 1 : page > totalPages);
  const shouldShowLoading = shouldCanonicalizeSearch || isPageOutOfRange;
  const content = resolveContent(state, name, shouldShowLoading);
  const from: CatalogLocation = { shopSlug: shopSlug ?? null, name, page, size };
  const isShopCatalog = sellerAccountId !== undefined && sellerAccountId !== '';
  const showCategoryGroups =
    content.kind === 'grid' && isShopCatalog && content.hasCategories;
  const categoryGroups =
    content.kind === 'grid' && showCategoryGroups ? groupProductsByCategory(content.products) : [];

  useEffect(() => {
    if (!shouldShowLoading) {
      return;
    }

    void setSearchParams(buildCatalogSearchParams({ name, page: 1, size }), { replace: true });
  }, [shouldShowLoading, name, size, setSearchParams]);

  function handleSelectPage(nextPage: number) {
    void setSearchParams(buildCatalogSearchParams({ name, page: nextPage, size }));
  }

  function handleSelectSize(nextSize: number) {
    void setSearchParams(buildCatalogSearchParams({ name, page: 1, size: nextSize }));
  }

  const paginationProps =
    content.kind === 'grid'
      ? { page, totalPages: content.totalPages, onSelectPage: handleSelectPage }
      : {};

  return (
    <div className="flex flex-col gap-4">
      <CatalogToolbar size={size} onSelectSize={handleSelectSize} {...paginationProps} />

      {content.kind === 'loading' ? <ProductGridStatus status="loading" /> : null}
      {content.kind === 'error' ? <ProductGridStatus status="error" onRetry={retry} /> : null}
      {content.kind === 'empty' ? (
        <ProductGridStatus
          status="empty"
          searchTerm={content.searchTerm}
          emptyCatalog={emptyCatalog}
        />
      ) : null}
      {content.kind === 'grid' && isShopCatalog && showCategoryGroups ? (
        <ProductCategoryGroups
          groups={categoryGroups}
          size={size}
          from={from}
          shop={shop}
        />
      ) : null}
      {content.kind === 'grid' && (!isShopCatalog || !showCategoryGroups) ? (
        <ProductGrid products={content.products} size={size} from={from} shop={shop} />
      ) : null}
    </div>
  );
}
