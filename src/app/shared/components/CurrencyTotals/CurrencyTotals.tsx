import { formatPrice } from '../../lib/format-price/format-price';

type CurrencyTotal = {
  currency: string;
  total: number;
};

type CurrencyTotalsProps = {
  totals: CurrencyTotal[];
  label?: string;
};

const DEFAULT_LABEL = 'Totales';

function buildCurrencyTotalLabel(currency: string): string {
  return `Total en ${currency}`;
}

export function CurrencyTotals({ totals, label = DEFAULT_LABEL }: CurrencyTotalsProps) {
  if (totals.length === 0) {
    return null;
  }

  return (
    <dl aria-label={label} className="flex min-w-0 flex-col gap-1">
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
