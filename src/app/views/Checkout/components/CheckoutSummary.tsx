import type { ShopCart } from '../../../shared/lib/cart/cart-types';
import { getCartTotalsByCurrency } from '../../../shared/lib/cart/cart-operations';
import { formatPrice } from '../../../shared/lib/format-price/format-price';
import { CurrencyTotals } from '../../../shared/components/CurrencyTotals/CurrencyTotals';
import { CART_COPY } from '../../../shared/components/Cart/constants';
import { CHECKOUT_COPY } from '../constants';

type CheckoutSummaryProps = {
  cart: ShopCart | null;
};

export function CheckoutSummary({ cart }: CheckoutSummaryProps) {
  if (cart === null || cart.items.length === 0) {
    return (
      <section
        aria-label={CHECKOUT_COPY.summaryTitle}
        className="flex min-w-0 flex-col gap-2 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
      >
        <h2 className="font-display text-lg font-bold break-words">
          {CHECKOUT_COPY.emptyTitle}
        </h2>
        <p className="text-sm break-words text-card-muted-foreground">
          {CHECKOUT_COPY.emptyHint}
        </p>
      </section>
    );
  }

  const totals = getCartTotalsByCurrency(cart);

  return (
    <section
      aria-label={CHECKOUT_COPY.summaryTitle}
      className="flex min-w-0 flex-col gap-4 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
    >
      <h2 className="font-display text-lg font-bold break-words">
        {CHECKOUT_COPY.summaryTitle}
      </h2>
      <p className="min-w-0 text-sm font-semibold break-words text-card-muted-foreground">
        {cart.shopName}
      </p>
      <ul role="list" className="flex min-w-0 flex-col divide-y divide-separator/60">
        {cart.items.map((item) => (
          <li
            key={item.productId}
            className="flex min-w-0 flex-col gap-1 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3"
          >
            <div className="min-w-0">
              <p className="min-w-0 break-words font-display text-sm font-bold">
                {item.name}
              </p>
              <p className="text-xs font-semibold text-card-muted-foreground">
                {CART_COPY.quantityLabel}: {item.quantity}
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-0.5 text-xs font-semibold text-card-muted-foreground sm:items-end">
              <span className="break-words">
                {CART_COPY.unitPriceLabel}: {formatPrice(item.unitPrice, item.currency)}
              </span>
              <span className="break-words text-card-foreground">
                {CART_COPY.lineTotalLabel}:{' '}
                {formatPrice(item.unitPrice * item.quantity, item.currency)}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <CurrencyTotals totals={totals} label={CART_COPY.totalsLabel} />
    </section>
  );
}
