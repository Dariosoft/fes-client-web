import { Lock } from 'lucide-react';
import type { OrderViewerRole } from '../../../shared/api/orders/types';
import { ORDER_DETAIL_COPY } from '../constants';

type ExclusivityFlyerProps = {
  viewerRole: OrderViewerRole;
};

export function ExclusivityFlyer({ viewerRole }: ExclusivityFlyerProps) {
  const message =
    viewerRole === 'BUYER'
      ? ORDER_DETAIL_COPY.exclusivityBuyer
      : ORDER_DETAIL_COPY.exclusivitySeller;

  return (
    <aside
      role="note"
      aria-label={ORDER_DETAIL_COPY.exclusivityLabel}
      className="flex min-w-0 items-start gap-2 rounded-xl border-2 border-[#92400e] bg-[#fef3c7] px-3 py-2 text-[#422006]"
    >
      <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p className="min-w-0 break-words text-sm font-semibold">{message}</p>
    </aside>
  );
}
