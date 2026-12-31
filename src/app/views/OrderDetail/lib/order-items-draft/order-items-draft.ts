import type { OrderItem } from '../../../../shared/api/orders/types';

export const ORDER_ITEM_QUANTITY_ERROR =
  'La cantidad debe ser un número entero mayor o igual a 1.';

export function isValidOrderItemQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1;
}

export function validateOrderItemQuantity(quantity: number): string | null {
  return isValidOrderItemQuantity(quantity) ? null : ORDER_ITEM_QUANTITY_ERROR;
}

export function parseOrderItemQuantityInput(rawValue: string): number | null {
  const trimmed = rawValue.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);

  return isValidOrderItemQuantity(parsed) ? parsed : null;
}

export function cloneOrderItems(items: OrderItem[]): OrderItem[] {
  return items.map((item) => ({ ...item }));
}

export function setOrderItemQuantity(
  items: OrderItem[],
  productId: string,
  quantity: number,
): OrderItem[] {
  if (!isValidOrderItemQuantity(quantity)) {
    return items;
  }

  if (!items.some((item) => item.productId === productId)) {
    return items;
  }

  return items.map((item) => (item.productId === productId ? { ...item, quantity } : item));
}

export function removeOrderItem(items: OrderItem[], productId: string): OrderItem[] {
  if (items.length <= 1) {
    return items;
  }

  if (!items.some((item) => item.productId === productId)) {
    return items;
  }

  return items.filter((item) => item.productId !== productId);
}

export function addOrderItem(items: OrderItem[], nextItem: OrderItem): OrderItem[] {
  if (!isValidOrderItemQuantity(nextItem.quantity)) {
    return items;
  }

  if (items.some((item) => item.productId === nextItem.productId)) {
    return items;
  }

  return [...items, { ...nextItem }];
}

export function hasUnsavedOrderItemChanges(
  savedItems: OrderItem[],
  draftItems: OrderItem[],
): boolean {
  if (savedItems.length !== draftItems.length) {
    return true;
  }

  const draftQuantities = new Map(
    draftItems.map((item) => [item.productId, item.quantity]),
  );

  return savedItems.some(
    (item) => draftQuantities.get(item.productId) !== item.quantity,
  );
}

export function areOrderItemQuantitiesValid(items: OrderItem[]): boolean {
  return items.length > 0 && items.every((item) => isValidOrderItemQuantity(item.quantity));
}

export function buildOrderItemsPayload(
  items: OrderItem[],
): { productId: string; quantity: number }[] {
  return items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
  }));
}
