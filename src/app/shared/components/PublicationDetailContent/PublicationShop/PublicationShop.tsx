import { Link } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import { buildShopPath, buildShopSlug } from '../../../lib/storefront-urls/storefront-urls';
import { PUBLICATION_DETAIL_COPY } from '../constants';

type PublicationShopProps = {
  shop: PublicShop | null;
};

export function PublicationShop({ shop }: PublicationShopProps) {
  if (shop === null) {
    return null;
  }

  const shopPath = buildShopPath(buildShopSlug(shop));

  return (
    <Link
      to={shopPath}
      aria-label={`Ver tienda ${shop.name}`}
      className="block min-h-11 rounded-2xl border-2 border-border bg-card p-4 transition-colors duration-200 ease-out hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
    >
      <h2 className="font-display text-base font-semibold text-foreground">
        {PUBLICATION_DETAIL_COPY.shopTitle}
      </h2>
      <p className="mt-1 min-w-0 break-words text-base text-foreground">{shop.name}</p>
    </Link>
  );
}
