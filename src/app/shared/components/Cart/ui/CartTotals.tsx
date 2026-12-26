import type { CartCurrencyTotal } from '../../../lib/cart/cart-types';
import { formatPrice } from '../../../lib/format-price/format-price';
import { CART_COPY, buildCurrencyTotalLabel } from '../constants';

type CartTotalsProps = {
  totals: CartCurrencyTotal[];
};

export function CartTotals({ totals }: CartTotalsProps) {
  if (totals.length === 0) {
    return null;
  }

  return (
    <dl
      aria-label={CART_COPY.totalsLabel}
      className="flex min-w-0 flex-col gap-1"
    >
      {totals.map(({ currency, total }) => (
        <div
          key={currency}
          className="flex min-w-0 items-baseline justify-between gap-2"
        >
          <dt className="min-w-0 text-xs font-semibold break-words text-popup-muted-foreground">
            {buildCurrencyTotalLabel(currency)}
          </dt>
          <dd className="min-w-0 text-right font-display text-sm font-bold break-words text-popup-foreground">
            {formatPrice(total, currency)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
