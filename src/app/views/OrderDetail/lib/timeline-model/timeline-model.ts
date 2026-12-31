import { ORDERS_STATUS } from '../../../../shared/api/orders/constants';
import type {
  OrderActorRole,
  OrderStatus,
  OrderTimelineEvent,
} from '../../../../shared/api/orders/types';

export const TIMELINE_MILESTONE_LABELS: Record<OrderStatus, string> = {
  PLACED: 'Pedido realizado',
  PREPARING: 'En preparación',
  SHIPPED: 'Enviado',
  RECEIVED: 'Recibido',
};

export const TIMELINE_ACTOR_LABELS: Record<OrderActorRole, string> = {
  BUYER: 'Comprador',
  SELLER: 'Vendedor',
};

export type TimelineMilestone = {
  status: OrderStatus;
  label: string;
  reached: boolean;
  occurredAt: string | null;
  actorRole: OrderActorRole | null;
  actorLabel: string | null;
};

export const TIMELINE_STATUS_ORDER: OrderStatus[] = [
  ORDERS_STATUS.placed,
  ORDERS_STATUS.preparing,
  ORDERS_STATUS.shipped,
  ORDERS_STATUS.received,
];

export function buildTimelineModel(timeline: OrderTimelineEvent[]): TimelineMilestone[] {
  return TIMELINE_STATUS_ORDER.map((status) => {
    const event = timeline.find((entry) => entry.eventType === status) ?? null;

    return {
      status,
      label: TIMELINE_MILESTONE_LABELS[status],
      reached: event !== null,
      occurredAt: event?.occurredAt ?? null,
      actorRole: event?.actorRole ?? null,
      actorLabel: event ? TIMELINE_ACTOR_LABELS[event.actorRole] : null,
    };
  });
}
