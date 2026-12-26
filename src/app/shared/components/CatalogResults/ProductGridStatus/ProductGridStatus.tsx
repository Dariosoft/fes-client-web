import { CATALOG_PAGE_SIZE } from '../../../config/catalog-search';
import { buildEmptySearchMessage, CATALOG_RESULTS_COPY } from '../constants';
import type { CatalogEmptyCopy } from '../constants';

type ProductGridStatusProps =
  | { status: 'loading' }
  | { status: 'empty'; searchTerm: string; emptyCatalog: CatalogEmptyCopy }
  | { status: 'error'; onRetry: () => void };

const SKELETON_KEYS = Array.from({ length: CATALOG_PAGE_SIZE }, (_value, index) => index);

function ProductGridLoading() {
  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">{CATALOG_RESULTS_COPY.loading}</span>
      <ul
        aria-hidden="true"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6"
      >
        {SKELETON_KEYS.map((skeletonKey) => (
          <li
            key={skeletonKey}
            className="flex flex-col gap-3 rounded-2xl border-2 border-border bg-card p-3"
          >
            <div className="aspect-square w-full rounded-xl bg-muted" />
            <div className="h-5 w-3/4 rounded bg-muted" />
            <div className="h-6 w-1/2 rounded bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProductGridEmpty({
  searchTerm,
  emptyCatalog,
}: {
  searchTerm: string;
  emptyCatalog: CatalogEmptyCopy;
}) {
  const isSearchEmpty = searchTerm !== '';

  return (
    <div className="rounded-2xl border-2 border-dashed border-border bg-card px-6 py-12 text-center">
      <p className="font-display text-lg font-semibold text-card-foreground">
        {isSearchEmpty ? buildEmptySearchMessage(searchTerm) : emptyCatalog.title}
      </p>
      <p className="mt-2 text-base text-card-muted-foreground">
        {isSearchEmpty ? CATALOG_RESULTS_COPY.emptySearchHint : emptyCatalog.hint}
      </p>
    </div>
  );
}

function ProductGridError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-destructive bg-card px-6 py-12 text-center"
    >
      <p className="font-display text-lg font-semibold text-card-foreground">
        {CATALOG_RESULTS_COPY.error}
      </p>
      <button
        type="button"
        className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-primary px-5 font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        onClick={onRetry}
      >
        {CATALOG_RESULTS_COPY.retry}
      </button>
    </div>
  );
}

export function ProductGridStatus(props: ProductGridStatusProps) {
  if (props.status === 'error') {
    return <ProductGridError onRetry={props.onRetry} />;
  }

  if (props.status === 'empty') {
    return <ProductGridEmpty searchTerm={props.searchTerm} emptyCatalog={props.emptyCatalog} />;
  }

  return <ProductGridLoading />;
}
