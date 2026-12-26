import type { ShopCart } from '../../../lib/cart/cart-types';
import { CART_COPY } from '../constants';
import { GlobalCartPreview } from './GlobalCartPreview';

type GlobalCartListProps = {
  carts: ShopCart[];
  openCart: () => void;
  onRemoveRequest: (cart: ShopCart) => void;
};

export function GlobalCartList({
  carts,
  openCart,
  onRemoveRequest,
}: GlobalCartListProps) {
  if (carts.length === 0) {
    return (
      <div className="flex min-w-0 flex-col items-center justify-center gap-2 py-10 text-center">
        <p className="min-w-0 break-words font-display text-base font-bold text-popup-foreground">
          {CART_COPY.globalEmptyTitle}
        </p>
        <p className="min-w-0 break-words text-sm text-popup-muted-foreground">
          {CART_COPY.globalEmptyHint}
        </p>
      </div>
    );
  }

  return (
    <ul role="list" className="flex min-w-0 flex-col divide-y divide-separator/60">
      {carts.map((cart) => (
        <GlobalCartPreview
          key={cart.sellerAccountId}
          cart={cart}
          openCart={openCart}
          onRemoveRequest={onRemoveRequest}
        />
      ))}
    </ul>
  );
}
