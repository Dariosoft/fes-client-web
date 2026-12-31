export const ORDERS_PATHS = {
  purchases: '/orders/purchases',
  purchaseDetail: (orderId: string) => `/orders/purchases/${encodeURIComponent(orderId)}`,
  receive: (orderId: string) =>
    `/orders/purchases/${encodeURIComponent(orderId)}/receive`,
  accept: (orderId: string) => `/orders/sales/${encodeURIComponent(orderId)}/accept`,
  items: (orderId: string) => `/orders/sales/${encodeURIComponent(orderId)}/items`,
  ship: (orderId: string) => `/orders/sales/${encodeURIComponent(orderId)}/ship`,
} as const;

export const ORDERS_STATUS = {
  placed: 'PLACED',
  preparing: 'PREPARING',
  shipped: 'SHIPPED',
  received: 'RECEIVED',
} as const;

export const ORDERS_STATUSES = [
  ORDERS_STATUS.placed,
  ORDERS_STATUS.preparing,
  ORDERS_STATUS.shipped,
  ORDERS_STATUS.received,
] as const;

export const ORDERS_ROLES = {
  buyer: 'BUYER',
  seller: 'SELLER',
} as const;

export const ORDERS_PERMISSIONS = {
  receive: 'RECEIVE',
  accept: 'ACCEPT',
  editItems: 'EDIT_ITEMS',
  ship: 'SHIP',
} as const;

export const ORDERS_PERMISSION_VALUES = [
  ORDERS_PERMISSIONS.receive,
  ORDERS_PERMISSIONS.accept,
  ORDERS_PERMISSIONS.editItems,
  ORDERS_PERMISSIONS.ship,
] as const;

export const ORDERS_CURRENCY_TOTALS_FIELD = 'totalsByCurrency';
