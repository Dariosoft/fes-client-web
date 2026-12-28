import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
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
  'min-h-11 w-full rounded-xl border-2 border-border bg-background py-2 pr-11 pl-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const LABEL_CLASS = 'text-sm font-semibold text-card-foreground';

const ERROR_CLASS = 'text-sm text-destructive';

const TOGGLE_BUTTON_CLASS =
  'absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-xl text-muted-foreground transition-colors duration-200 ease-out hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={passwordId} className={LABEL_CLASS}>
          {passwordLabel}
        </label>
        <div className="relative">
          <input
            id={passwordId}
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => onPasswordChange(event.target.value)}
            autoComplete="new-password"
            minLength={AUTH_PASSWORD_MIN_LENGTH}
            aria-invalid={passwordError !== null}
            aria-describedby={passwordError !== null ? passwordErrorId : undefined}
            className={FIELD_CLASS}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={showPassword}
            aria-controls={passwordId}
            onClick={() => setShowPassword((visible) => !visible)}
            className={TOGGLE_BUTTON_CLASS}
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-5" />
            ) : (
              <Eye aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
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
        <div className="relative">
          <input
            id={confirmationId}
            name="passwordConfirmation"
            type={showConfirmation ? 'text' : 'password'}
            value={confirmation}
            onChange={(event) => onConfirmationChange(event.target.value)}
            autoComplete="new-password"
            minLength={AUTH_PASSWORD_MIN_LENGTH}
            aria-invalid={confirmationError !== null}
            aria-describedby={confirmationError !== null ? confirmationErrorId : undefined}
            className={FIELD_CLASS}
          />
          <button
            type="button"
            aria-label={
              showConfirmation
                ? 'Ocultar confirmación de contraseña'
                : 'Mostrar confirmación de contraseña'
            }
            aria-pressed={showConfirmation}
            aria-controls={confirmationId}
            onClick={() => setShowConfirmation((visible) => !visible)}
            className={TOGGLE_BUTTON_CLASS}
          >
            {showConfirmation ? (
              <EyeOff aria-hidden="true" className="size-5" />
            ) : (
              <Eye aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
        {confirmationError !== null ? (
          <p id={confirmationErrorId} role="alert" className={ERROR_CLASS}>
            {confirmationError}
          </p>
        ) : null}
      </div>
    </div>
  );
}
