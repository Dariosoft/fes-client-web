import { useId } from 'react';
import { CHECKOUT_COPY } from '../constants';
import type {
  NewAddressErrors,
  NewAddressField,
  NewAddressValues,
} from '../lib/checkout-validation/checkout-validation';

type NewAddressFormProps = {
  values: NewAddressValues;
  errors: NewAddressErrors;
  onChange: (field: NewAddressField, value: string) => void;
  disabled?: boolean;
};

const FIELD_ORDER: NewAddressField[] = [
  'label',
  'street',
  'number',
  'locality',
  'postalCode',
  'province',
];

const INPUT_CLASS =
  'min-h-11 w-full min-w-0 rounded-xl border-2 border-border bg-background px-3 text-sm text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60';

export function NewAddressForm({ values, errors, onChange, disabled = false }: NewAddressFormProps) {
  const idPrefix = useId();

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="font-display text-base font-bold break-words text-card-foreground">
        {CHECKOUT_COPY.newAddressTitle}
      </h3>
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELD_ORDER.map((field) => {
          const inputId = `${idPrefix}-${field}`;
          const errorId = `${inputId}-error`;
          const error = errors[field];
          const isRequired = field !== 'label';

          return (
            <div
              key={field}
              className={`flex min-w-0 flex-col gap-1 ${field === 'label' ? 'sm:col-span-2' : ''}`}
            >
              <label
                htmlFor={inputId}
                className="min-w-0 break-words text-xs font-semibold text-card-foreground"
              >
                {CHECKOUT_COPY.fields[field]}
              </label>
              <input
                id={inputId}
                type="text"
                value={values[field]}
                required={isRequired}
                disabled={disabled}
                aria-invalid={error !== undefined}
                aria-describedby={error !== undefined ? errorId : undefined}
                onChange={(event) => onChange(field, event.target.value)}
                className={INPUT_CLASS}
              />
              {error !== undefined ? (
                <p id={errorId} role="alert" className="text-xs font-semibold text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
