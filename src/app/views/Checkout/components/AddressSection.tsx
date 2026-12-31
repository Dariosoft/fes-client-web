import { useId } from 'react';
import type { Address } from '../../../shared/api/account/types';
import { CHECKOUT_COPY } from '../constants';
import type {
  NewAddressErrors,
  NewAddressField,
  NewAddressValues,
} from '../lib/checkout-validation/checkout-validation';
import { NewAddressForm } from './NewAddressForm';

export type AddressLoadStatus = 'loading' | 'error' | 'ready';

export type AddressSectionProps = {
  addresses: Address[];
  status: AddressLoadStatus;
  onRetry: () => void;
  selectionMode: 'saved' | 'new';
  selectedAddressId: string | null;
  onSelectSaved: (addressId: string) => void;
  onSelectNew: () => void;
  newAddressValues: NewAddressValues;
  newAddressErrors: NewAddressErrors;
  onNewAddressChange: (field: NewAddressField, value: string) => void;
  disabled?: boolean;
};

function formatAddress(address: Address): string {
  const label = address.label !== null && address.label.trim() !== '' ? `${address.label}: ` : '';

  return `${label}${address.street} ${address.number}, ${address.locality}, ${address.province} (${address.postalCode})`;
}

export function AddressSection({
  addresses,
  status,
  onRetry,
  selectionMode,
  selectedAddressId,
  onSelectSaved,
  onSelectNew,
  newAddressValues,
  newAddressErrors,
  onNewAddressChange,
  disabled = false,
}: AddressSectionProps) {
  const idPrefix = useId();

  return (
    <section
      aria-label={CHECKOUT_COPY.addressesTitle}
      className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
    >
      <h2 className="font-display text-lg font-bold break-words">
        {CHECKOUT_COPY.addressesTitle}
      </h2>

      {status === 'loading' ? (
        <p role="status" className="text-sm font-semibold text-card-muted-foreground">
          {CHECKOUT_COPY.addressesLoading}
        </p>
      ) : null}

      {status === 'error' ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm font-semibold text-destructive">
            {CHECKOUT_COPY.addressesError}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border-2 border-border px-4 text-sm font-bold text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {CHECKOUT_COPY.retry}
          </button>
        </div>
      ) : null}

      {status === 'ready' ? (
        <div className="flex min-w-0 flex-col gap-3">
          {addresses.length === 0 ? (
            <p className="text-sm break-words text-card-muted-foreground">
              {CHECKOUT_COPY.addressesEmpty}
            </p>
          ) : (
            <ul role="list" className="flex min-w-0 flex-col gap-2">
              {addresses.map((address) => {
                const inputId = `${idPrefix}-address-${address.id}`;

                return (
                  <li key={address.id} className="min-w-0">
                    <label
                      htmlFor={inputId}
                      className="flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-xl border-2 border-border px-3 py-2 text-sm font-semibold text-card-foreground"
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name="delivery-address"
                        value={address.id}
                        checked={selectionMode === 'saved' && selectedAddressId === address.id}
                        disabled={disabled}
                        onChange={() => onSelectSaved(address.id)}
                        className="size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      />
                      <span className="min-w-0 break-words">{formatAddress(address)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          <label
            htmlFor={`${idPrefix}-new-address`}
            className="flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-xl border-2 border-border px-3 py-2 text-sm font-semibold text-card-foreground"
          >
            <input
              id={`${idPrefix}-new-address`}
              type="radio"
              name="delivery-address"
              value="new"
              checked={selectionMode === 'new'}
              disabled={disabled}
              onChange={onSelectNew}
              className="size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <span className="min-w-0 break-words">{CHECKOUT_COPY.newAddressOption}</span>
          </label>

          {selectionMode === 'new' ? (
            <NewAddressForm
              values={newAddressValues}
              errors={newAddressErrors}
              onChange={onNewAddressChange}
              disabled={disabled}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
