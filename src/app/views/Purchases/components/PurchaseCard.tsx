import { Link } from 'react-router-dom';
import type { OrderSummary } from '../../../shared/api/orders/types';
import { CurrencyTotals } from '../../../shared/components/CurrencyTotals/CurrencyTotals';
import { OrderStatusPill } from '../../../shared/components/OrderStatusPill/OrderStatusPill';
import { formatDateTime } from '../../../shared/lib/format-date-time/format-date-time';
import { PURCHASES_COPY } from '../constants';

type PurchaseCardProps = {
  purchase: OrderSummary;
};

export function PurchaseCard({ purchase }: PurchaseCardProps) {
  return (
    <Link
      to={`/pedidos/${encodeURIComponent(purchase.id)}`}
      aria-label={`${PURCHASES_COPY.openDetailLabel} ${purchase.id}`}
      className="block min-w-0 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground transition-colors hover:bg-card-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <article className="flex min-w-0 flex-col gap-3">
        <header className="flex min-w-0 flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="min-w-0 break-words font-display text-base font-bold">
              {PURCHASES_COPY.orderLabel} {purchase.id}
            </h2>
            <p className="min-w-0 break-words text-xs font-semibold text-card-muted-foreground">
              {PURCHASES_COPY.shopLabel}: {purchase.shopName}
            </p>
            <p className="min-w-0 break-words text-xs font-semibold text-card-muted-foreground">
              {PURCHASES_COPY.dateLabel}: {formatDateTime(purchase.createdAt)}
            </p>
          </div>
          <OrderStatusPill status={purchase.status} />
        </header>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-card-muted-foreground">
            {PURCHASES_COPY.itemsLabel}
          </p>
          <ul role="list" className="mt-1 flex min-w-0 flex-col gap-0.5">
            {purchase.items.map((item) => (
              <li
                key={item.productId}
                className="min-w-0 break-words text-sm font-semibold text-card-foreground"
              >
                {item.quantity} × {item.name}
              </li>
            ))}
          </ul>
        </div>
        <CurrencyTotals
          totals={purchase.totalsByCurrency}
          label={PURCHASES_COPY.totalsLabel}
        />
      </article>
    </Link>
  );
}
