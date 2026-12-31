import type { CartCurrencyTotal } from '../../../lib/cart/cart-types';
import { CurrencyTotals } from '../../CurrencyTotals/CurrencyTotals';
import { CART_COPY } from '../constants';

type CartTotalsProps = {
  totals: CartCurrencyTotal[];
};

export function CartTotals({ totals }: CartTotalsProps) {
  return <CurrencyTotals totals={totals} label={CART_COPY.totalsLabel} />;
}
