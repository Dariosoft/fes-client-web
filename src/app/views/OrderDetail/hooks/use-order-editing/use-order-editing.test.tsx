import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OrderDetail, OrderItem } from '../../../../shared/api/orders/types';
import { putOrderItems } from '../../../../shared/api/orders/put-order-items/put-order-items';
import { useOrderEditing } from './use-order-editing';

vi.mock('../../../../shared/api/orders/put-order-items/put-order-items');

const putOrderItemsMock = vi.mocked(putOrderItems);

function buildItem(productId: string, quantity = 1): OrderItem {
  return {
    productId,
    name: `Producto ${productId}`,
    unitPrice: 1000,
    currency: 'ARS',
    quantity,
    stock: 5,
  };
}

function buildDetail(status = 'PREPARING'): OrderDetail {
  return {
    id: 'order-1',
    createdAt: '2026-12-31T14:00:00Z',
    shopName: 'Bazar del Sur',
    sellerAccountId: 'seller-1',
    items: [buildItem('product-1', 1), buildItem('product-2', 2)],
    totalsByCurrency: [{ currency: 'ARS', total: 3000 }],
    status: status as OrderDetail['status'],
    deliveryAddress: {
      street: 'Calle 1',
      number: '10',
      locality: 'Centro',
      postalCode: '5000',
      province: 'Córdoba',
    },
    deliveryNotes: null,
    permissions: ['EDIT_ITEMS', 'SHIP'],
    timeline: [],
    viewerRole: 'SELLER',
  };
}

function setup(detail = buildDetail()) {
  const onDetailUpdated = vi.fn();
  const refreshDetail = vi.fn().mockResolvedValue(detail);
  const hook = renderHook(() => useOrderEditing({
    orderId: 'order-1',
    detail,
    onDetailUpdated,
    refreshDetail,
  }));

  return { ...hook, onDetailUpdated, refreshDetail };
}

describe('useOrderEditing', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts with a clean draft clone and no unsaved changes', () => {
    const { result } = setup();

    expect(result.current.draftItems).toEqual(buildDetail().items);
    expect(result.current.draftItems[0]).not.toBe(buildDetail().items[0]);
    expect(result.current.hasUnsavedChanges).toBe(false);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.canRemoveItem).toBe(true);
  });

  it('updates quantities with integer validation and detects unsaved changes', () => {
    const { result } = setup();

    act(() => result.current.changeQuantityInput('product-1', '3'));
    expect(result.current.draftItems[0].quantity).toBe(3);
    expect(result.current.hasUnsavedChanges).toBe(true);
    expect(result.current.hasValidationErrors).toBe(false);

    act(() => result.current.changeQuantityInput('product-1', '0'));
    expect(result.current.quantityErrors['product-1']).toBe(
      'La cantidad debe ser un número entero mayor o igual a 1.',
    );
    expect(result.current.hasValidationErrors).toBe(true);

    act(() => result.current.changeQuantityInput('product-1', '1.5'));
    expect(result.current.hasValidationErrors).toBe(true);

    act(() => result.current.changeQuantityInput('product-1', '2'));
    expect(result.current.quantityErrors['product-1']).toBeUndefined();
    expect(result.current.draftItems[0].quantity).toBe(2);
    expect(result.current.hasValidationErrors).toBe(false);
  });

  it('removes items but never leaves the order empty', () => {
    const { result } = setup();

    act(() => result.current.removeItem('product-2'));
    expect(result.current.draftItems.map((item) => item.productId)).toEqual(['product-1']);
    expect(result.current.canRemoveItem).toBe(false);
    expect(result.current.hasUnsavedChanges).toBe(true);

    act(() => result.current.removeItem('product-1'));
    expect(result.current.draftItems.map((item) => item.productId)).toEqual(['product-1']);
  });

  it('adds products without duplicating them', () => {
    const { result } = setup();

    act(() => result.current.addProduct(buildItem('product-3')));
    expect(result.current.draftItems.map((item) => item.productId)).toEqual([
      'product-1',
      'product-2',
      'product-3',
    ]);
    expect(result.current.hasUnsavedChanges).toBe(true);

    act(() => result.current.addProduct(buildItem('product-1')));
    expect(result.current.draftItems).toHaveLength(3);
  });

  it('saves changes with PUT items, applies the updated detail and clears unsaved changes', async () => {
    const initial = buildDetail();
    const updated = {
      ...initial,
      items: [buildItem('product-1', 3), buildItem('product-2', 2)],
      totalsByCurrency: [{ currency: 'ARS', total: 5000 }],
    };
    putOrderItemsMock.mockResolvedValue(updated);
    const { result, onDetailUpdated } = setup(initial);

    act(() => result.current.changeQuantityInput('product-1', '3'));
    await act(() => result.current.saveChanges());

    expect(putOrderItemsMock).toHaveBeenCalledWith('order-1', {
      items: [
        { productId: 'product-1', quantity: 3 },
        { productId: 'product-2', quantity: 2 },
      ],
    });
    expect(onDetailUpdated).toHaveBeenCalledWith(updated);
    expect(result.current.draftItems[0].quantity).toBe(3);
    expect(result.current.isSaving).toBe(false);
  });

  it('refreshes the detail when the PUT response is empty', async () => {
    const initial = buildDetail();
    const refreshed = {
      ...initial,
      items: [buildItem('product-1', 4)],
    };
    putOrderItemsMock.mockResolvedValue(null);
    const { result, onDetailUpdated, refreshDetail } = setup(initial);

    refreshDetail.mockResolvedValue(refreshed);
    act(() => result.current.changeQuantityInput('product-1', '4'));
    await act(() => result.current.saveChanges());

    expect(refreshDetail).toHaveBeenCalledOnce();
    expect(onDetailUpdated).toHaveBeenCalledWith(refreshed);
  });

  it('does not save without changes or with validation errors and keeps state on failure', async () => {
    const { result } = setup();

    await act(() => result.current.saveChanges());
    expect(putOrderItemsMock).not.toHaveBeenCalled();

    act(() => result.current.changeQuantityInput('product-1', '0'));
    await act(() => result.current.saveChanges());
    expect(putOrderItemsMock).not.toHaveBeenCalled();

    act(() => result.current.changeQuantityInput('product-1', '5'));
    putOrderItemsMock.mockRejectedValue(new Error('network down'));
    await act(() => result.current.saveChanges());

    expect(result.current.draftItems[0].quantity).toBe(5);
    expect(result.current.hasUnsavedChanges).toBe(true);
    expect(result.current.saveError).toContain('conectar');
    await waitFor(() => expect(result.current.isSaving).toBe(false));
  });
});
