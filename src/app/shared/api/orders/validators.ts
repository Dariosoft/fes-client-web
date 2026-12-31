import {
  ORDERS_PERMISSION_VALUES,
  ORDERS_ROLES,
  ORDERS_STATUSES,
} from './constants';
import type {
  OrderActionPermission,
  OrderActorRole,
  OrderAddressSnapshot,
  OrderCurrencyTotal,
  OrderDetail,
  OrderItem,
  OrderStatus,
  OrderSummary,
  OrderTimelineEvent,
  OrderViewerRole,
} from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isIntegerAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum;
}

function isParseableDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function hasValue(value: unknown, allowed: readonly string[]): boolean {
  return typeof value === 'string' && allowed.includes(value);
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return hasValue(value, ORDERS_STATUSES);
}

export function isOrderActorRole(value: unknown): value is OrderActorRole {
  return hasValue(value, Object.values(ORDERS_ROLES));
}

export function isOrderViewerRole(value: unknown): value is OrderViewerRole {
  return hasValue(value, Object.values(ORDERS_ROLES));
}

export function isOrderPermission(value: unknown): value is OrderActionPermission {
  return hasValue(value, ORDERS_PERMISSION_VALUES);
}

export function isOrderCurrencyTotal(value: unknown): value is OrderCurrencyTotal {
  return (
    isRecord(value) &&
    isNonEmptyString(value.currency) &&
    isFiniteNumber(value.total) &&
    value.total >= 0
  );
}

export function isOrderItem(value: unknown): value is OrderItem {
  return (
    isRecord(value) &&
    isNonEmptyString(value.productId) &&
    isNonEmptyString(value.name) &&
    isFiniteNumber(value.unitPrice) &&
    value.unitPrice >= 0 &&
    isNonEmptyString(value.currency) &&
    isIntegerAtLeast(value.quantity, 1) &&
    (value.stock === null || isIntegerAtLeast(value.stock, 0))
  );
}

export function isOrderTimelineEvent(value: unknown): value is OrderTimelineEvent {
  return (
    isRecord(value) &&
    isOrderStatus(value.eventType) &&
    isParseableDate(value.occurredAt) &&
    isOrderActorRole(value.actorRole)
  );
}

function isOptionalLabel(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

export function isOrderAddressSnapshot(value: unknown): value is OrderAddressSnapshot {
  return (
    isRecord(value) &&
    isOptionalLabel(value.label) &&
    isNonEmptyString(value.street) &&
    isNonEmptyString(value.number) &&
    isNonEmptyString(value.locality) &&
    isNonEmptyString(value.postalCode) &&
    isNonEmptyString(value.province)
  );
}

export function isOrderSummary(value: unknown): value is OrderSummary {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isParseableDate(value.createdAt) &&
    isNonEmptyString(value.shopName) &&
    Array.isArray(value.items) &&
    value.items.every(isOrderItem) &&
    Array.isArray(value.totalsByCurrency) &&
    value.totalsByCurrency.every(isOrderCurrencyTotal) &&
    isOrderStatus(value.status)
  );
}

export function isOrderDetail(value: unknown): value is OrderDetail {
  if (!isOrderSummary(value)) {
    return false;
  }

  const record = value as unknown as Record<string, unknown>;

  return (
    isNonEmptyString(record.sellerAccountId) &&
    isOrderAddressSnapshot(record.deliveryAddress) &&
    (record.deliveryNotes === null || typeof record.deliveryNotes === 'string') &&
    Array.isArray(record.permissions) &&
    record.permissions.every(isOrderPermission) &&
    Array.isArray(record.timeline) &&
    record.timeline.every(isOrderTimelineEvent) &&
    isOrderViewerRole(record.viewerRole)
  );
}

function extractListItems(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) {
    return payload as unknown[];
  }

  if (isRecord(payload) && Array.isArray(payload.items)) {
    return payload.items as unknown[];
  }

  return null;
}

export function normalizeOrderSummaries(payload: unknown): OrderSummary[] | null {
  const items = extractListItems(payload);

  if (items === null || !items.every(isOrderSummary)) {
    return null;
  }

  return items;
}

export function isCreateOrderResponse(value: unknown): value is { id: string } {
  return isRecord(value) && isNonEmptyString(value.id);
}
