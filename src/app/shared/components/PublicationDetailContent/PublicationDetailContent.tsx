import type { PublicShop } from '../../api/account/types';
import type { PublicationDetail as PublicationDetailData } from '../../api/catalog/types';
import { AddToCartPanel } from '../Cart/ui/AddToCartPanel';
import { formatPrice } from '../../lib/format-price/format-price';
import { formatStockLabel } from '../../lib/format-stock-label/format-stock-label';
import { PUBLICATION_DETAIL_COPY } from './constants';
import { PublicationCategoryPill } from './PublicationCategoryPill/PublicationCategoryPill';
import { PublicationGallery } from './PublicationGallery/PublicationGallery';
import { PublicationShop } from './PublicationShop/PublicationShop';

type PublicationDetailContentProps = {
  publication: PublicationDetailData;
  shop: PublicShop | null;
  returnHref?: string;
};

export function PublicationDetailContent({
  publication,
  shop,
  returnHref,
}: PublicationDetailContentProps) {
  const description =
    publication.description === null || publication.description.trim() === ''
      ? PUBLICATION_DETAIL_COPY.missingDescription
      : publication.description;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-10">
      <div className="min-w-0">
        <PublicationGallery images={publication.images} productName={publication.name} />
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <h1 className="min-w-0 break-words font-display text-2xl font-bold text-foreground sm:text-3xl">
          {publication.name}
        </h1>

        <PublicationCategoryPill category={publication.category} />

        <p className="font-display text-2xl font-bold text-foreground">
          {formatPrice(publication.price, publication.currency)}
        </p>

        <p className="text-base font-semibold text-muted-foreground">
          {formatStockLabel(publication.stock)}
        </p>

        <AddToCartPanel publication={publication} shop={shop} returnHref={returnHref} />

        <section className="flex flex-col gap-2">
          <h2 className="font-display text-base font-semibold text-foreground">
            {PUBLICATION_DETAIL_COPY.descriptionTitle}
          </h2>
          <p className="whitespace-pre-line break-words text-base text-foreground">{description}</p>
        </section>

        <PublicationShop shop={shop} />
      </div>
    </div>
  );
}
