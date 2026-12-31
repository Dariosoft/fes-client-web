import type { OrderStatus } from '../../api/orders/types';

type OrderStatusVisual = {
  label: string;
  className: string;
};

export const ORDER_STATUS_VISUALS: Record<OrderStatus, OrderStatusVisual> = {
  PLACED: {
    label: 'Pedido realizado',
    className: 'bg-[#bae6fd] text-[#082f49]',
  },
  PREPARING: {
    label: 'En preparación',
    className: 'bg-[#fde68a] text-[#422006]',
  },
  SHIPPED: {
    label: 'Enviado',
    className: 'bg-[#15803d] text-white',
  },
  RECEIVED: {
    label: 'Recibido',
    className: 'bg-black text-white',
  },
};

type OrderStatusPillProps = {
  status: OrderStatus;
};

export function OrderStatusPill({ status }: OrderStatusPillProps) {
  const visual = ORDER_STATUS_VISUALS[status];

  return (
    <span
      data-status={status}
      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 font-display text-xs font-bold ${visual.className}`}
    >
      {visual.label}
    </span>
  );
}
