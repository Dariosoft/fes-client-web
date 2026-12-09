import { CatalogResults } from '../../shared/components/CatalogResults/CatalogResults';
import { STOREFRONT_COPY } from './constants';

export function Storefront() {
  return (
    <section
      aria-label={STOREFRONT_COPY.sectionLabel}
      className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14"
    >
      <CatalogResults emptyCatalog={STOREFRONT_COPY.emptyCatalog} />
    </section>
  );
}
