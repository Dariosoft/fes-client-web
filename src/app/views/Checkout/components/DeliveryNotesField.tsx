import { useId } from 'react';
import { CHECKOUT_COPY } from '../constants';

type DeliveryNotesFieldProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function DeliveryNotesField({
  value,
  onChange,
  disabled = false,
}: DeliveryNotesFieldProps) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;

  return (
    <section
      aria-label={CHECKOUT_COPY.notesTitle}
      className="flex min-w-0 flex-col gap-2 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
    >
      <h2 className="font-display text-lg font-bold break-words">
        {CHECKOUT_COPY.notesTitle}
      </h2>
      <label
        htmlFor={fieldId}
        className="min-w-0 break-words text-sm font-semibold text-card-foreground"
      >
        {CHECKOUT_COPY.notesLabel}
      </label>
      <textarea
        id={fieldId}
        value={value}
        disabled={disabled}
        aria-describedby={hintId}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full min-w-0 rounded-xl border-2 border-border bg-background px-3 py-2 text-sm text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
      />
      <p id={hintId} className="text-xs break-words text-card-muted-foreground">
        {CHECKOUT_COPY.notesHint}
      </p>
    </section>
  );
}
