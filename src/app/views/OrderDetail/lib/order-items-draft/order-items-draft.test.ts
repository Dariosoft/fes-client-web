import { describe, expect, it } from 'vitest';
import type { OrderItem } from '../../../../shared/api/orders/types';
import {
  addOrderItem,
  areOrderItemQuantitiesValid,
  buildOrderItemsPayload,
  cloneOrderItems,
  hasUnsavedOrderItemChanges,
  ORDER_ITEM_QUANTITY_ERROR,
  parseOrderItemQuantityInput,
  removeOrderItem,
  setOrderItemQuantity,
  validateOrderItemQuantity,
} from './order-items-draft';

const items: OrderItem[] = [
  {
    productId: 'product-1',
    name: 'Zapatillas urbanas',
    unitPrice: 1000,
    currency: 'ARS',
    quantity: 1,
    stock: 5,
  },
  {
    productId: 'product-2',
    name: 'Billetera',
    unitPrice: 20,
    currency: 'USD',
    quantity: 2,
    stock: 5,
  },
];

const newItem: OrderItem = {
  productId: 'product-3',
  name: 'Bufanda',
  unitPrice: 500,
  currency: 'ARS',
  quantity: 1,
  stock: 3,
};

describe('order-items-draft', () => {
  it('accepts quantity 1 and rejects zero, decimals and negatives', () => {
    expect(validateOrderItemQuantity(1)).toBeNull();
    expect(validateOrderItemQuantity(3)).toBeNull();
    expect(validateOrderItemQuantity(0)).toBe(ORDER_ITEM_QUANTITY_ERROR);
    expect(validateOrderItemQuantity(1.5)).toBe(ORDER_ITEM_QUANTITY_ERROR);
    expect(validateOrderItemQuantity(-2)).toBe(ORDER_ITEM_QUANTITY_ERROR);
    expect(parseOrderItemQuantityInput('2')).toBe(2);
    expect(parseOrderItemQuantityInput('0')).toBeNull();
    expect(parseOrderItemQuantityInput('1.5')).toBeNull();
    expect(parseOrderItemQuantityInput('-1')).toBeNull();
    expect(parseOrderItemQuantityInput('abc')).toBeNull();
    expect(parseOrderItemQuantityInput('')).toBeNull();
  });

  it('updates a valid quantity and rejects invalid quantities', () => {
    const updated = setOrderItemQuantity(items, 'product-1', 4);

    expect(updated[0].quantity).toBe(4);
    expect(items[0].quantity).toBe(1);
    expect(setOrderItemQuantity(items, 'product-1', 0)).toBe(items);
    expect(setOrderItemQuantity(items, 'missing', 4)).toBe(items);
  });

  it('removes an item only while at least one other item remains', () => {
    expect(removeOrderItem(items, 'product-1').map((item) => item.productId)).toEqual([
      'product-2',
    ]);
    expect(removeOrderItem([items[0]], 'product-1')).toEqual([items[0]]);
    expect(removeOrderItem(items, 'missing')).toBe(items);
  });

  it('adds an item without duplicating existing products', () => {
    const added = addOrderItem(items, newItem);

    expect(added).toHaveLength(3);
    expect(added[2]).toEqual(newItem);
    expect(addOrderItem(items, { ...newItem, productId: 'product-1' })).toBe(items);
    expect(addOrderItem(items, { ...newItem, quantity: 0 })).toBe(items);
  });

  it('detects unsaved changes by comparing productId and quantity', () => {
    expect(hasUnsavedOrderItemChanges(items, cloneOrderItems(items))).toBe(false);
    expect(
      hasUnsavedOrderItemChanges(items, setOrderItemQuantity(items, 'product-1', 2)),
    ).toBe(true);
    expect(hasUnsavedOrderItemChanges(items, addOrderItem(items, newItem))).toBe(true);
    expect(hasUnsavedOrderItemChanges(items, removeOrderItem(items, 'product-1'))).toBe(true);
    expect(
      hasUnsavedOrderItemChanges(items, [
        { ...items[0], productId: 'other' },
        items[1],
      ]),
    ).toBe(true);
  });

  it('builds the payload without prices and validates non-empty integer quantities', () => {
    expect(buildOrderItemsPayload(items)).toEqual([
      { productId: 'product-1', quantity: 1 },
      { productId: 'product-2', quantity: 2 },
    ]);
    expect(buildOrderItemsPayload(items)[0]).not.toHaveProperty('unitPrice');
    expect(areOrderItemQuantitiesValid(items)).toBe(true);
    expect(areOrderItemQuantitiesValid([])).toBe(false);
    expect(areOrderItemQuantitiesValid([{ ...items[0], quantity: 0 }])).toBe(false);
  });
});
