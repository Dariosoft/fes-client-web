import { Search } from 'lucide-react';
import { useId, type FormEvent } from 'react';
import { matchPath, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CATALOG_SEARCH_MAX_LENGTH,
  CATALOG_SEARCH_PARAMS,
  normalizeCatalogSearchTerm,
} from '../../../shared/config/catalog-search';
import { buildCatalogSearchParams } from '../../../shared/lib/catalog-location/catalog-location';
import { readCatalogSearch } from '../../../shared/lib/catalog-location/read-catalog-search';

const SHOP_DETAIL_PATH = '/shop/:sellerAccountId/publication/:id';
const SHOP_PATH = '/shop/:sellerAccountId';
const SEARCH_WITHIN_SHOP_FIELD = 'searchWithinShop';

function readSellerAccountId(pathname: string): string | null {
  const detailMatch = matchPath(SHOP_DETAIL_PATH, pathname);

  if (detailMatch !== null) {
    return detailMatch.params.sellerAccountId ?? null;
  }

  return matchPath(SHOP_PATH, pathname)?.params.sellerAccountId ?? null;
}

function readSubmittedTerm(form: HTMLFormElement): string {
  const submittedValue = new FormData(form).get(CATALOG_SEARCH_PARAMS.name);

  return normalizeCatalogSearchTerm(typeof submittedValue === 'string' ? submittedValue : '');
}

export function ProductSearch() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const inputId = useId();
  const sellerAccountId = readSellerAccountId(location.pathname);
  const appliedTerm = normalizeCatalogSearchTerm(searchParams.get(CATALOG_SEARCH_PARAMS.name) ?? '');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const term = readSubmittedTerm(form);
    const { size } = readCatalogSearch(searchParams);
    const searchWithinShop = new FormData(form).get(SEARCH_WITHIN_SHOP_FIELD) !== null;
    const nextParams = buildCatalogSearchParams({ name: term, page: 1, size });
    const pathname =
      sellerAccountId !== null && searchWithinShop
        ? `/shop/${encodeURIComponent(sellerAccountId)}`
        : '/';

    void navigate({ pathname, search: nextParams.toString() });
  }

  return (
    <form
      role="search"
      aria-label="Buscar productos"
      className="flex w-full items-center gap-2"
      onSubmit={handleSubmit}
    >
      <div className="flex h-11 min-w-0 flex-1 items-center rounded-xl border-2 border-border bg-card pl-3 pr-1.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
        <label htmlFor={inputId} className="sr-only">
          Buscar productos por nombre
        </label>
        <input
          id={inputId}
          key={appliedTerm}
          type="search"
          name={CATALOG_SEARCH_PARAMS.name}
          defaultValue={appliedTerm}
          maxLength={CATALOG_SEARCH_MAX_LENGTH}
          placeholder="Buscar productos"
          autoComplete="off"
          className="h-full w-full min-w-0 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none"
        />

        {sellerAccountId !== null ? (
          <>
            <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-border" />
            <label className="flex h-full shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <span className="whitespace-nowrap">Solo tienda</span>
              <input
                key={sellerAccountId}
                type="checkbox"
                name={SEARCH_WITHIN_SHOP_FIELD}
                value="shop"
                defaultChecked
                aria-label="Buscar solo dentro de esta tienda"
                className="size-4 shrink-0 cursor-pointer accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </label>
          </>
        ) : null}
      </div>

      <button
        type="submit"
        aria-label="Buscar"
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-foreground bg-card text-foreground transition-colors duration-200 ease-out hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
      >
        <Search aria-hidden="true" className="size-5" />
      </button>
    </form>
  );
}
