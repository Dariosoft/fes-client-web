import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getOrderDetail } from '../../../../shared/api/orders/get-order-detail/get-order-detail';
import type { OrderDetail } from '../../../../shared/api/orders/types';
import { useOrderDetail } from './use-order-detail';

vi.mock('../../../../shared/api/orders/get-order-detail/get-order-detail');

const getOrderDetailMock = vi.mocked(getOrderDetail);

function buildDetail(overrides: Partial<OrderDetail> = {}): OrderDetail {
  return {
    id: 'order-1',
    createdAt: '2026-12-31T14:00:00Z',
    shopName: 'Bazar del Sur',
    sellerAccountId: 'seller-1',
    items: [
      {
        productId: 'product-1',
        name: 'Zapatillas urbanas',
        unitPrice: 1000,
        currency: 'ARS',
        quantity: 1,
        stock: 5,
      },
    ],
    totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
    status: 'PLACED',
    deliveryAddress: {
      street: 'Av. Siempre Viva',
      number: '742',
      locality: 'Springfield',
      postalCode: '1234',
      province: 'Buenos Aires',
    },
    deliveryNotes: null,
    permissions: ['ACCEPT'],
    timeline: [
      { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
    ],
    viewerRole: 'SELLER',
    ...overrides,
  };
}

describe('useOrderDetail', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the detail and exposes it when ready', async () => {
    getOrderDetailMock.mockResolvedValue(buildDetail());
    const { result } = renderHook(() => useOrderDetail('order-1'));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.detail?.id).toBe('order-1');
    const firstCall = getOrderDetailMock.mock.calls[0];

    expect(firstCall?.[0]).toBe('order-1');
    expect(firstCall?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('reports an error without detail and retries', async () => {
    getOrderDetailMock.mockRejectedValueOnce(new Error('missing'));
    getOrderDetailMock.mockResolvedValueOnce(buildDetail());
    const { result } = renderHook(() => useOrderDetail('order-1'));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.detail).toBeNull();
    expect(result.current.errorMessage).toContain('Intentá nuevamente');

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.detail?.id).toBe('order-1');
  });

  it('applies updated details and refreshes the latest detail', async () => {
    getOrderDetailMock.mockResolvedValueOnce(buildDetail());
    getOrderDetailMock.mockResolvedValueOnce(buildDetail({ status: 'PREPARING' }));
    const { result } = renderHook(() => useOrderDetail('order-1'));

    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.applyDetail(buildDetail({ status: 'SHIPPED' })));
    expect(result.current.detail?.status).toBe('SHIPPED');

    await act(async () => {
      const refreshed = await result.current.refreshDetail();

      expect(refreshed.status).toBe('PREPARING');
    });
    expect(result.current.detail?.status).toBe('PREPARING');
  });

  it('aborts the in-flight request on unmount', async () => {
    let capturedSignal: AbortSignal | undefined;

    getOrderDetailMock.mockImplementation(
      (_orderId: string, options?: { signal?: AbortSignal }) => {
        capturedSignal = options?.signal;

        return new Promise<OrderDetail>(() => undefined);
      },
    );

    const { unmount } = renderHook(() => useOrderDetail('order-1'));

    await waitFor(() => expect(capturedSignal).toBeDefined());
    expect(capturedSignal?.aborted).toBe(false);

    unmount();

    expect(capturedSignal?.aborted).toBe(true);
  });
});
