import { useCallback, useState } from 'react';
import type { OrderDetail, OrderItem } from '../../../../shared/api/orders/types';
import { putOrderItems } from '../../../../shared/api/orders/put-order-items/put-order-items';
import { getOrderErrorMessage } from '../../../../shared/lib/order-error-messages/order-error-messages';
import {
  addOrderItem,
  areOrderItemQuantitiesValid,
  buildOrderItemsPayload,
  cloneOrderItems,
  hasUnsavedOrderItemChanges,
  parseOrderItemQuantityInput,
  removeOrderItem,
  setOrderItemQuantity,
  ORDER_ITEM_QUANTITY_ERROR,
} from '../../lib/order-items-draft/order-items-draft';

type UseOrderEditingOptions = {
  orderId: string;
  detail: OrderDetail;
  onDetailUpdated: (detail: OrderDetail) => void;
  refreshDetail: () => Promise<OrderDetail>;
};

export type UseOrderEditingResult = {
  draftItems: OrderItem[];
  quantityInputs: Record<string, string>;
  quantityErrors: Record<string, string>;
  hasUnsavedChanges: boolean;
  hasValidationErrors: boolean;
  isSaving: boolean;
  saveError: string | null;
  canRemoveItem: boolean;
  changeQuantityInput: (productId: string, rawValue: string) => void;
  removeItem: (productId: string) => void;
  addProduct: (item: OrderItem) => void;
  saveChanges: () => Promise<void>;
};

function buildQuantityInputs(items: OrderItem[]): Record<string, string> {
  return Object.fromEntries(
    items.map((item) => [item.productId, String(item.quantity)]),
  );
}

function clearQuantityError(
  errors: Record<string, string>,
  productId: string,
): Record<string, string> {
  if (errors[productId] === undefined) {
    return errors;
  }

  const next = { ...errors };

  delete next[productId];

  return next;
}

export function useOrderEditing({
  orderId,
  detail,
  onDetailUpdated,
  refreshDetail,
}: UseOrderEditingOptions): UseOrderEditingResult {
  const [savedItems, setSavedItems] = useState<OrderItem[]>(() => cloneOrderItems(detail.items));
  const [draftItems, setDraftItems] = useState<OrderItem[]>(() => cloneOrderItems(detail.items));
  const [quantityInputs, setQuantityInputs] = useState<Record<string, string>>(() =>
    buildQuantityInputs(detail.items),
  );
  const [quantityErrors, setQuantityErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const changeQuantityInput = useCallback((productId: string, rawValue: string) => {
    setQuantityInputs((current) => ({ ...current, [productId]: rawValue }));

    const parsed = parseOrderItemQuantityInput(rawValue);

    if (parsed === null) {
      setQuantityErrors((current) => ({
        ...current,
        [productId]: ORDER_ITEM_QUANTITY_ERROR,
      }));
      return;
    }

    setQuantityErrors((current) => clearQuantityError(current, productId));
    setDraftItems((current) => setOrderItemQuantity(current, productId, parsed));
  }, []);

  const removeItem = useCallback((productId: string) => {
    setDraftItems((current) => removeOrderItem(current, productId));
    setQuantityInputs((current) => {
      const next = { ...current };

      delete next[productId];

      return next;
    });
    setQuantityErrors((current) => clearQuantityError(current, productId));
  }, []);

  const addProduct = useCallback((item: OrderItem) => {
    setDraftItems((current) => addOrderItem(current, item));
    setQuantityInputs((current) => ({
      ...current,
      [item.productId]: String(item.quantity),
    }));
    setQuantityErrors((current) => clearQuantityError(current, item.productId));
  }, []);

  const hasUnsavedChanges = hasUnsavedOrderItemChanges(savedItems, draftItems);
  const hasValidationErrors =
    Object.keys(quantityErrors).length > 0 || !areOrderItemQuantitiesValid(draftItems);

  const saveChanges = useCallback(async () => {
    if (isSaving || !hasUnsavedChanges || hasValidationErrors) {
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      const response = await putOrderItems(orderId, {
        items: buildOrderItemsPayload(draftItems),
      });
      const updated = response ?? (await refreshDetail());
      const nextItems = cloneOrderItems(updated.items);

      onDetailUpdated(updated);
      setSavedItems(nextItems);
      setDraftItems(cloneOrderItems(updated.items));
      setQuantityInputs(buildQuantityInputs(updated.items));
      setQuantityErrors({});
    } catch (error) {
      setSaveError(getOrderErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }, [
    draftItems,
    hasUnsavedChanges,
    hasValidationErrors,
    isSaving,
    onDetailUpdated,
    orderId,
    refreshDetail,
  ]);

  return {
    draftItems,
    quantityInputs,
    quantityErrors,
    hasUnsavedChanges,
    hasValidationErrors,
    isSaving,
    saveError,
    canRemoveItem: draftItems.length > 1,
    changeQuantityInput,
    removeItem,
    addProduct,
    saveChanges,
  };
}
