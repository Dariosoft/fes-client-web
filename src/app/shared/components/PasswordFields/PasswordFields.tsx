import { useId } from 'react';
import { AUTH_PASSWORD_MIN_LENGTH } from '../../lib/auth-validation/auth-validation';

export type PasswordFieldsProps = {
  password: string;
  confirmation: string;
  onPasswordChange: (value: string) => void;
  onConfirmationChange: (value: string) => void;
  passwordError?: string | null;
  confirmationError?: string | null;
  passwordLabel?: string;
  confirmationLabel?: string;
};

const FIELD_CLASS =
  'min-h-11 w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const LABEL_CLASS = 'text-sm font-semibold text-card-foreground';

const ERROR_CLASS = 'text-sm text-destructive';

export function PasswordFields({
  password,
  confirmation,
  onPasswordChange,
  onConfirmationChange,
  passwordError = null,
  confirmationError = null,
  passwordLabel = 'Contraseña',
  confirmationLabel = 'Confirmar contraseña',
}: PasswordFieldsProps) {
  const passwordId = useId();
  const confirmationId = useId();
  const passwordErrorId = useId();
  const confirmationErrorId = useId();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={passwordId} className={LABEL_CLASS}>
          {passwordLabel}
        </label>
        <input
          id={passwordId}
          name="password"
          type="password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          autoComplete="new-password"
          minLength={AUTH_PASSWORD_MIN_LENGTH}
          aria-invalid={passwordError !== null}
          aria-describedby={passwordError !== null ? passwordErrorId : undefined}
          className={FIELD_CLASS}
        />
        {passwordError !== null ? (
          <p id={passwordErrorId} role="alert" className={ERROR_CLASS}>
            {passwordError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={confirmationId} className={LABEL_CLASS}>
          {confirmationLabel}
        </label>
        <input
          id={confirmationId}
          name="passwordConfirmation"
          type="password"
          value={confirmation}
          onChange={(event) => onConfirmationChange(event.target.value)}
          autoComplete="new-password"
          minLength={AUTH_PASSWORD_MIN_LENGTH}
          aria-invalid={confirmationError !== null}
          aria-describedby={confirmationError !== null ? confirmationErrorId : undefined}
          className={FIELD_CLASS}
        />
        {confirmationError !== null ? (
          <p id={confirmationErrorId} role="alert" className={ERROR_CLASS}>
            {confirmationError}
          </p>
        ) : null}
      </div>
    </div>
  );
}
