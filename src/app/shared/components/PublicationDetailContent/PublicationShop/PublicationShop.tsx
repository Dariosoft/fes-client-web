import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import { buildShopPath, buildShopSlug } from '../../../lib/storefront-urls/storefront-urls';
import { PUBLICATION_DETAIL_COPY } from '../constants';

type PublicationShopProps = {
  shop: PublicShop | null;
};

const SHOP_LINK_CLASS =
  'inline-flex min-h-11 w-fit max-w-[calc(50%-0.25rem)] min-w-0 items-center justify-between gap-2 rounded-xl border-2 border-border bg-card px-4 py-2 font-display text-sm font-semibold text-card-foreground transition-colors duration-200 ease-out hover:border-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

export function PublicationShop({ shop }: PublicationShopProps) {
  if (shop === null) {
    return null;
  }

  const shopPath = buildShopPath(buildShopSlug(shop));

  return (
    <Link
      to={shopPath}
      aria-label={`Ver tienda ${shop.name}`}
      title={shop.name}
      className={SHOP_LINK_CLASS}
    >
      <span className="flex min-w-0 flex-col text-left">
        <h2 className="font-display text-base font-semibold leading-tight text-card-foreground">
          {PUBLICATION_DETAIL_COPY.shopTitle}
        </h2>
        <span className="min-w-0 truncate text-sm text-card-foreground">{shop.name}</span>
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );
}
