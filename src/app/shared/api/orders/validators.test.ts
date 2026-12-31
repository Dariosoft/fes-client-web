import { describe, expect, it } from 'vitest';
import {
  isCreateOrderResponse,
  isOrderAddressSnapshot,
  isOrderCurrencyTotal,
  isOrderDetail,
  isOrderItem,
  isOrderPermission,
  isOrderStatus,
  isOrderSummary,
  isOrderTimelineEvent,
  normalizeOrderSummaries,
} from './validators';

const summary = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur',
  items: [
    {
      productId: 'product-1',
      name: 'Zapatillas urbanas',
      unitPrice: 45999.5,
      currency: 'ARS',
      quantity: 2,
      stock: 3,
    },
  ],
  totalsByCurrency: [{ currency: 'ARS', total: 91999 }],
  status: 'PREPARING',
};

const detail = {
  ...summary,
  sellerAccountId: 'seller-1',
  deliveryAddress: {
    label: 'Casa',
    street: 'Av. Siempre Viva',
    number: '742',
    locality: 'Springfield',
    postalCode: '1234',
    province: 'Buenos Aires',
  },
  deliveryNotes: 'Entregar por la tarde',
  permissions: ['ACCEPT', 'EDIT_ITEMS', 'SHIP', 'RECEIVE'],
  timeline: [
    { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
    { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
  ],
  viewerRole: 'SELLER',
};

describe('orders validators', () => {
  it('accepts all known statuses, roles and permissions', () => {
    expect(['PLACED', 'PREPARING', 'SHIPPED', 'RECEIVED'].every(isOrderStatus)).toBe(true);
    expect(isOrderStatus('CANCELLED')).toBe(false);
    expect([
      'RECEIVE',
      'ACCEPT',
      'EDIT_ITEMS',
      'SHIP',
    ].every(isOrderPermission)).toBe(true);
    expect(isOrderPermission('DELETE')).toBe(false);
  });

  it('validates order items including stock and integer quantities', () => {
    expect(isOrderItem(summary.items[0])).toBe(true);
    expect(isOrderItem({ ...summary.items[0], stock: null })).toBe(true);
    expect(isOrderItem({ ...summary.items[0], quantity: 0 })).toBe(false);
    expect(isOrderItem({ ...summary.items[0], quantity: 1.5 })).toBe(false);
    expect(isOrderItem({ ...summary.items[0], stock: -1 })).toBe(false);
    expect(isOrderItem({ ...summary.items[0], unitPrice: Number.NaN })).toBe(false);
    expect(isOrderItem({ ...summary.items[0], productId: '' })).toBe(false);
  });

  it('validates currency totals, timeline events and address snapshots', () => {
    expect(isOrderCurrencyTotal({ currency: 'ARS', total: 0 })).toBe(true);
    expect(isOrderCurrencyTotal({ currency: '', total: 1 })).toBe(false);
    expect(isOrderCurrencyTotal({ currency: 'ARS', total: -1 })).toBe(false);
    expect(isOrderTimelineEvent(detail.timeline[0])).toBe(true);
    expect(
      isOrderTimelineEvent({ ...detail.timeline[0], occurredAt: 'invalid' }),
    ).toBe(false);
    expect(isOrderTimelineEvent({ ...detail.timeline[0], actorRole: 'ADMIN' })).toBe(false);
    expect(isOrderAddressSnapshot(detail.deliveryAddress)).toBe(true);
    expect(isOrderAddressSnapshot({ ...detail.deliveryAddress, label: undefined })).toBe(true);
    expect(isOrderAddressSnapshot({ ...detail.deliveryAddress, street: '' })).toBe(false);
    expect(isOrderAddressSnapshot({ ...detail.deliveryAddress, label: 5 })).toBe(false);
  });

  it('validates summaries and details', () => {
    expect(isOrderSummary(summary)).toBe(true);
    expect(isOrderSummary({ ...summary, status: 'UNKNOWN' })).toBe(false);
    expect(isOrderSummary({ ...summary, createdAt: 'not-a-date' })).toBe(false);
    expect(isOrderSummary({ ...summary, totalsByCurrency: [{ currency: 'ARS', total: -1 }] })).toBe(false);
    expect(isOrderDetail(detail)).toBe(true);
    expect(isOrderDetail({ ...detail, sellerAccountId: '' })).toBe(false);
    expect(isOrderDetail({ ...detail, permissions: ['DELETE'] })).toBe(false);
    expect(isOrderDetail({ ...detail, timeline: [{ bad: true }] })).toBe(false);
    expect(isOrderDetail({ ...detail, viewerRole: 'ADMIN' })).toBe(false);
    expect(isOrderDetail({ ...detail, deliveryNotes: 5 })).toBe(false);
    expect(isOrderDetail({ ...detail, deliveryAddress: null })).toBe(false);
  });

  it('normalizes purchase lists from an array or { items }', () => {
    expect(normalizeOrderSummaries([summary])).toEqual([summary]);
    expect(normalizeOrderSummaries({ items: [summary] })).toEqual([summary]);
    expect(normalizeOrderSummaries({ data: [summary] })).toBeNull();
    expect(normalizeOrderSummaries([{ ...summary, id: '' }])).toBeNull();
  });

  it('validates create order responses', () => {
    expect(isCreateOrderResponse({ id: 'order-1' })).toBe(true);
    expect(isCreateOrderResponse({})).toBe(false);
    expect(isCreateOrderResponse({ id: '' })).toBe(false);
  });
});
