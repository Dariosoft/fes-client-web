import type { OrderDetail } from '../../../shared/api/orders/types';
import { OrderStatusPill } from '../../../shared/components/OrderStatusPill/OrderStatusPill';
import { formatDateTime } from '../../../shared/lib/format-date-time/format-date-time';
import { ORDER_DETAIL_COPY } from '../constants';

type OrderHeaderProps = {
  detail: OrderDetail;
};

export function OrderHeader({ detail }: OrderHeaderProps) {
  return (
    <header className="flex min-w-0 flex-col gap-2 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <h1 className="min-w-0 break-words font-display text-2xl font-bold">
          {ORDER_DETAIL_COPY.orderLabel} {detail.id}
        </h1>
        <OrderStatusPill status={detail.status} />
      </div>
      <p className="min-w-0 break-words text-sm font-semibold text-card-muted-foreground">
        {ORDER_DETAIL_COPY.dateLabel}: {formatDateTime(detail.createdAt)}
      </p>
      <p className="min-w-0 break-words text-sm font-semibold text-card-muted-foreground">
        {ORDER_DETAIL_COPY.shopLabel}: {detail.shopName}
      </p>
    </header>
  );
}
