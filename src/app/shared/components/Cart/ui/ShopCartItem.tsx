import { X } from 'lucide-react';
import type { CartItem } from '../../../lib/cart/cart-types';
import { formatPrice } from '../../../lib/format-price/format-price';
import {
  CART_COPY,
  buildDecreaseQuantityLabel,
  buildIncreaseQuantityLabel,
  buildRemoveItemLabel,
} from '../constants';
import { useCart } from '../hooks/use-cart/use-cart';
import './ShopCartItem.css';

type ShopCartItemProps = {
  sellerAccountId: string;
  item: CartItem;
  onRemoveRequest: (item: CartItem) => void;
};

const QUANTITY_BUTTON_CLASS =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent font-display text-xl leading-none font-bold text-accent transition duration-200 ease-out hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none';

export function ShopCartItem({
  sellerAccountId,
  item,
  onRemoveRequest,
}: ShopCartItemProps) {
  const { incrementItem, decrementItem } = useCart();
  const canIncrease =
    item.stock === null || (item.stock > 0 && item.quantity < item.stock);

  return (
    <li className="relative flex min-w-0 flex-col gap-2 py-3 pr-12">
      <p className="min-w-0 break-words font-display text-sm font-semibold text-foreground">
        {item.name}
      </p>

      <div className="flex min-w-0 items-center gap-2">
        <span className="text-xs text-muted-foreground">{CART_COPY.quantityLabel}</span>
        <div
          role="group"
          aria-label={`${CART_COPY.quantityLabel} de ${item.name}`}
          className="flex items-center gap-1"
        >
          <button
            type="button"
            aria-label={buildDecreaseQuantityLabel(item.name)}
            disabled={item.quantity <= 1}
            onClick={() => decrementItem(sellerAccountId, item.productId)}
            className={QUANTITY_BUTTON_CLASS}
          >
            <span aria-hidden="true">−</span>
          </button>
          <span
            key={String(item.quantity)}
            className="shop-cart-quantity-pop inline-block min-w-6 text-center font-display text-base font-bold text-foreground"
          >
            {item.quantity}
          </span>
          <button
            type="button"
            aria-label={buildIncreaseQuantityLabel(item.name)}
            disabled={!canIncrease}
            onClick={() => incrementItem(sellerAccountId, item.productId)}
            className={QUANTITY_BUTTON_CLASS}
          >
            <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>

      <p className="min-w-0 break-words text-xs text-muted-foreground">
        {`${CART_COPY.unitPriceLabel}: ${formatPrice(item.unitPrice, item.currency)}`}
      </p>
      <p className="min-w-0 break-words font-display text-sm font-bold text-foreground">
        {`${CART_COPY.lineTotalLabel}: ${formatPrice(
          item.unitPrice * item.quantity,
          item.currency,
        )}`}
      </p>

      <button
        type="button"
        aria-label={buildRemoveItemLabel(item.name)}
        onClick={() => onRemoveRequest(item)}
        className="absolute top-1 right-0 z-10 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-transparent text-foreground transition-colors duration-200 ease-out hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
    </li>
  );
}
