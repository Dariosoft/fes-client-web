import type { OrderDetail } from '../../../shared/api/orders/types';
import { CurrencyTotals } from '../../../shared/components/CurrencyTotals/CurrencyTotals';
import { formatPrice } from '../../../shared/lib/format-price/format-price';
import { ORDER_DETAIL_COPY } from '../constants';

type OrderSummarySectionProps = {
  detail: OrderDetail;
};

function formatDeliveryAddress(detail: OrderDetail): string {
  const { deliveryAddress } = detail;
  const label =
    deliveryAddress.label !== undefined && deliveryAddress.label.trim() !== ''
      ? `${deliveryAddress.label}: `
      : '';

  return `${label}${deliveryAddress.street} ${deliveryAddress.number}, ${deliveryAddress.locality}, ${deliveryAddress.province} (${deliveryAddress.postalCode})`;
}

export function OrderSummarySection({ detail }: OrderSummarySectionProps) {
  const notes = detail.deliveryNotes?.trim() ?? '';

  return (
    <section
      aria-label={ORDER_DETAIL_COPY.summaryTitle}
      className="flex min-w-0 flex-col gap-4 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
    >
      <h2 className="font-display text-lg font-bold break-words">
        {ORDER_DETAIL_COPY.summaryTitle}
      </h2>

      <div className="flex min-w-0 flex-col gap-2">
        <h3 className="font-display text-base font-bold break-words">
          {ORDER_DETAIL_COPY.itemsTitle}
        </h3>
        <ul role="list" className="flex min-w-0 flex-col divide-y divide-separator/60">
          {detail.items.map((item) => (
            <li
              key={item.productId}
              className="flex min-w-0 flex-col gap-1 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3"
            >
              <div className="min-w-0">
                <p className="min-w-0 break-words text-sm font-bold">{item.name}</p>
                <p className="text-xs font-semibold text-card-muted-foreground">
                  {ORDER_DETAIL_COPY.quantityLabel}: {item.quantity}
                </p>
              </div>
              <div className="flex min-w-0 flex-col gap-0.5 text-xs font-semibold text-card-muted-foreground sm:items-end">
                <span className="break-words">
                  {ORDER_DETAIL_COPY.unitPriceLabel}:{' '}
                  {formatPrice(item.unitPrice, item.currency)}
                </span>
                <span className="break-words text-card-foreground">
                  {ORDER_DETAIL_COPY.lineTotalLabel}:{' '}
                  {formatPrice(item.unitPrice * item.quantity, item.currency)}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <CurrencyTotals
          totals={detail.totalsByCurrency}
          label={ORDER_DETAIL_COPY.totalsLabel}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-display text-base font-bold break-words">
          {ORDER_DETAIL_COPY.addressTitle}
        </h3>
        <p className="min-w-0 break-words text-sm font-semibold">
          {formatDeliveryAddress(detail)}
        </p>
      </div>

      {notes !== '' ? (
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-display text-base font-bold break-words">
            {ORDER_DETAIL_COPY.notesTitle}
          </h3>
          <p className="min-w-0 break-words text-sm font-semibold">{notes}</p>
        </div>
      ) : null}
    </section>
  );
}
