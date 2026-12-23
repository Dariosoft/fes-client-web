import {
  getCartTotalsByCurrency,
} from '../../../lib/cart/cart-operations';
import type { CartItem } from '../../../lib/cart/cart-types';
import { CART_COPY } from '../constants';
import { useCart } from '../hooks/use-cart/use-cart';
import { CartTotals } from './CartTotals';
import { ShopCartItem } from './ShopCartItem';

type ShopCartListProps = {
  onRemoveRequest: (sellerAccountId: string, item: CartItem) => void;
};

export function ShopCartList({ onRemoveRequest }: ShopCartListProps) {
  const { carts, target } = useCart();
  const sellerAccountId = target.mode === 'shop' ? target.sellerAccountId : null;
  const cart =
    sellerAccountId === null
      ? null
      : (carts.find((entry) => entry.sellerAccountId === sellerAccountId) ?? null);

  if (cart === null || cart.items.length === 0) {
    return (
      <div className="flex min-w-0 flex-col items-center justify-center gap-2 py-10 text-center">
        <p className="min-w-0 break-words text-sm font-semibold text-muted-foreground">
          {CART_COPY.shopEmpty}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ul role="list" className="flex min-w-0 flex-col divide-y divide-border/60">
        {cart.items.map((item) => (
          <ShopCartItem
            key={item.productId}
            sellerAccountId={cart.sellerAccountId}
            item={item}
            onRemoveRequest={(removedItem) =>
              onRemoveRequest(cart.sellerAccountId, removedItem)
            }
          />
        ))}
      </ul>

      <CartTotals totals={getCartTotalsByCurrency(cart)} />
    </div>
  );
}
