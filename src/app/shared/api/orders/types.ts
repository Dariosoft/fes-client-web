import type {
  ORDERS_PERMISSIONS,
  ORDERS_ROLES,
  ORDERS_STATUS,
} from './constants';

export type OrderStatus = (typeof ORDERS_STATUS)[keyof typeof ORDERS_STATUS];
export type OrderActorRole = (typeof ORDERS_ROLES)[keyof typeof ORDERS_ROLES];
export type OrderViewerRole = (typeof ORDERS_ROLES)[keyof typeof ORDERS_ROLES];
export type OrderActionPermission =
  (typeof ORDERS_PERMISSIONS)[keyof typeof ORDERS_PERMISSIONS];

export type OrderCurrencyTotal = {
  currency: string;
  total: number;
};

export type OrderItem = {
  productId: string;
  name: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  stock: number | null;
};

export type OrderTimelineEvent = {
  eventType: OrderStatus;
  occurredAt: string;
  actorRole: OrderActorRole;
};

export type OrderAddressSnapshot = {
  label?: string;
  street: string;
  number: string;
  locality: string;
  postalCode: string;
  province: string;
};

export type OrderSummary = {
  id: string;
  createdAt: string;
  shopName: string;
  items: OrderItem[];
  totalsByCurrency: OrderCurrencyTotal[];
  status: OrderStatus;
};

export type OrderDetail = OrderSummary & {
  sellerAccountId: string;
  deliveryAddress: OrderAddressSnapshot;
  deliveryNotes: string | null;
  permissions: OrderActionPermission[];
  timeline: OrderTimelineEvent[];
  viewerRole: OrderViewerRole;
};

export type CreateOrderRequest = {
  tenantId: string;
  items: { productId: string; quantity: number }[];
  deliveryAddress: OrderAddressSnapshot;
  deliveryNotes?: string;
};
