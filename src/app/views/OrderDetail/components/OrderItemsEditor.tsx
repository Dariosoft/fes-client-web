import { Minus, Plus, Trash2 } from 'lucide-react';
import { useId } from 'react';
import type { OrderItem } from '../../../shared/api/orders/types';
import { formatPrice } from '../../../shared/lib/format-price/format-price';
import { ORDER_DETAIL_COPY } from '../constants';

type OrderItemsEditorProps = {
  items: OrderItem[];
  quantityInputs: Record<string, string>;
  quantityErrors: Record<string, string>;
  canRemoveItem: boolean;
  hasUnsavedChanges: boolean;
  hasValidationErrors: boolean;
  isSaving: boolean;
  saveError: string | null;
  disabled?: boolean;
  onQuantityChange: (productId: string, value: string) => void;
  onRemoveItem: (productId: string) => void;
  onOpenProductPicker: () => void;
  onSaveChanges: () => void;
};

const BUTTON_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border-2 border-border px-3 text-sm font-bold text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60';
const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 font-display font-bold text-on-primary hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60';

export function OrderItemsEditor({
  items,
  quantityInputs,
  quantityErrors,
  canRemoveItem,
  hasUnsavedChanges,
  hasValidationErrors,
  isSaving,
  saveError,
  disabled = false,
  onQuantityChange,
  onRemoveItem,
  onOpenProductPicker,
  onSaveChanges,
}: OrderItemsEditorProps) {
  const idPrefix = useId();
  const isBlocked = disabled || isSaving;

  return (
    <section
      aria-label={ORDER_DETAIL_COPY.editItemsTitle}
      className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold break-words">
          {ORDER_DETAIL_COPY.editItemsTitle}
        </h2>
        <button
          type="button"
          onClick={onOpenProductPicker}
          disabled={isBlocked}
          className={BUTTON_CLASS}
        >
          <Plus aria-hidden="true" className="mr-1 size-4" />
          {ORDER_DETAIL_COPY.addProducts}
        </button>
      </div>

      <ul role="list" className="flex min-w-0 flex-col divide-y divide-separator/60">
        {items.map((item) => {
          const inputId = `${idPrefix}-${item.productId}`;
          const errorId = `${inputId}-error`;
          const error = quantityErrors[item.productId];
          const inputValue = quantityInputs[item.productId] ?? String(item.quantity);

          return (
            <li key={item.productId} className="flex min-w-0 flex-col gap-2 py-3">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="min-w-0 break-words text-sm font-bold">{item.name}</p>
                  <p className="min-w-0 break-words text-xs font-semibold text-card-muted-foreground">
                    {ORDER_DETAIL_COPY.unitPriceLabel}:{' '}
                    {formatPrice(item.unitPrice, item.currency)}
                  </p>
                  <p className="min-w-0 break-words text-xs font-semibold text-card-foreground">
                    {ORDER_DETAIL_COPY.lineTotalLabel}:{' '}
                    {formatPrice(item.unitPrice * item.quantity, item.currency)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`${ORDER_DETAIL_COPY.removeItemLabelPrefix} ${item.name}`}
                  disabled={isBlocked || !canRemoveItem}
                  onClick={() => onRemoveItem(item.productId)}
                  className={BUTTON_CLASS}
                >
                  <Trash2 aria-hidden="true" className="mr-1 size-4" />
                  {ORDER_DETAIL_COPY.removeItem}
                </button>
              </div>

              <div className="flex min-w-0 flex-wrap items-end gap-2">
                <label
                  htmlFor={inputId}
                  className="min-w-0 break-words text-xs font-semibold"
                >
                  {ORDER_DETAIL_COPY.quantityInputLabel} {item.name}
                </label>
                <div className="flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`${ORDER_DETAIL_COPY.decreaseQuantity} ${item.name}`}
                    disabled={isBlocked || item.quantity <= 1}
                    onClick={() => onQuantityChange(item.productId, String(item.quantity - 1))}
                    className={BUTTON_CLASS}
                  >
                    <Minus aria-hidden="true" className="size-4" />
                  </button>
                  <input
                    id={inputId}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={inputValue}
                    disabled={isBlocked}
                    aria-invalid={error !== undefined}
                    aria-describedby={error !== undefined ? errorId : undefined}
                    onChange={(event) => onQuantityChange(item.productId, event.target.value)}
                    className="min-h-11 w-20 min-w-0 rounded-xl border-2 border-border bg-background px-3 text-center text-sm text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <button
                    type="button"
                    aria-label={`${ORDER_DETAIL_COPY.increaseQuantity} ${item.name}`}
                    disabled={isBlocked}
                    onClick={() => onQuantityChange(item.productId, String(item.quantity + 1))}
                    className={BUTTON_CLASS}
                  >
                    <Plus aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </div>

              {error !== undefined ? (
                <p id={errorId} role="alert" className="text-xs font-semibold text-destructive">
                  {error}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>

      {saveError !== null ? (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {saveError}
        </p>
      ) : null}

      <button
        type="button"
        disabled={isBlocked || !hasUnsavedChanges || hasValidationErrors}
        aria-busy={isSaving}
        onClick={onSaveChanges}
        className={PRIMARY_BUTTON_CLASS}
      >
        {isSaving ? ORDER_DETAIL_COPY.savingChanges : ORDER_DETAIL_COPY.saveChanges}
      </button>
    </section>
  );
}
