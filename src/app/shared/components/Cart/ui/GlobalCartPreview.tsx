import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getCartTotalsByCurrency,
  getCartUnitCount,
} from '../../../lib/cart/cart-operations';
import type { ShopCart } from '../../../lib/cart/cart-types';
import { buildShopPath } from '../../../lib/storefront-urls/storefront-urls';
import { buildRemoveCartLabel, buildUnitCountLabel } from '../constants';
import { CartTotals } from './CartTotals';

type GlobalCartPreviewProps = {
  cart: ShopCart;
  openCart: () => void;
  onRemoveRequest: (cart: ShopCart) => void;
};

export function GlobalCartPreview({
  cart,
  openCart,
  onRemoveRequest,
}: GlobalCartPreviewProps) {
  const unitCount = getCartUnitCount(cart);
  const totals = getCartTotalsByCurrency(cart);
  const shopHref = `${buildShopPath(cart.shopSlug)}?cart=open`;

  return (
    <li className="relative min-w-0 py-2">
      <Link
        to={shopHref}
        onClick={openCart}
        className="flex min-w-0 flex-col gap-2 rounded-xl bg-transparent p-2 pr-12 transition-colors duration-200 ease-out hover:bg-highlight/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
      >
        <span className="min-w-0 break-words font-display text-base font-bold text-popup-foreground">
          {cart.shopName}
        </span>
        <span className="min-w-0 break-words text-xs font-semibold text-popup-muted-foreground">
          {buildUnitCountLabel(unitCount)}
        </span>
        <CartTotals totals={totals} />
      </Link>

      <button
        type="button"
        aria-label={buildRemoveCartLabel(cart.shopName)}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onRemoveRequest(cart);
        }}
        className="absolute top-1 right-0 z-10 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-transparent text-popup-foreground transition-colors duration-200 ease-out hover:bg-popup-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
    </li>
  );
}
