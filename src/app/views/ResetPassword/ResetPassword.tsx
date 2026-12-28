import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ACCOUNT_PARAMS } from '../../shared/api/account/constants';
import { postResetPassword } from '../../shared/api/account/post-reset-password/post-reset-password';
import { PasswordFields } from '../../shared/components/PasswordFields/PasswordFields';
import {
  AUTH_ERROR_MESSAGES,
  isAuthTokenError,
  resolveAuthErrorMessage,
} from '../../shared/lib/auth-error-messages/auth-error-messages';
import {
  DEFAULT_AUTH_RETURN_URL,
  buildForgotPasswordPath,
  readPreviousUrl,
  redirectToUrl,
  resolveAuthReturnUrl,
} from '../../shared/lib/auth-return-url/auth-return-url';
import {
  validatePassword,
  validatePasswordConfirmation,
} from '../../shared/lib/auth-validation/auth-validation';

const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none';

const SECONDARY_LINK_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center rounded-xl border-2 border-border bg-transparent px-4 text-center text-sm font-bold text-card-foreground transition-colors duration-200 ease-out hover:bg-card-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

type PasswordErrors = {
  password: string | null;
  confirmation: string | null;
};

export function ResetPassword() {
  const location = useLocation();
  const token = new URLSearchParams(location.search).get(ACCOUNT_PARAMS.token);
  const previousUrl =
    readPreviousUrl(location.state, location.search) ?? DEFAULT_AUTH_RETURN_URL;
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<PasswordErrors>({
    password: null,
    confirmation: null,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tokenErrorMessage, setTokenErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const recoveryPath = buildForgotPasswordPath(previousUrl);

  function handlePasswordChange(value: string) {
    setPassword(value);
    setErrors((current) => ({ ...current, password: null }));
    setErrorMessage(null);
  }

  function handleConfirmationChange(value: string) {
    setConfirmation(value);
    setErrors((current) => ({ ...current, confirmation: null }));
    setErrorMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (token === null || token === '' || isSubmitting) {
      return;
    }

    const nextErrors: PasswordErrors = {
      password: validatePassword(password),
      confirmation: validatePasswordConfirmation(password, confirmation),
    };

    setErrors(nextErrors);

    if (nextErrors.password !== null || nextErrors.confirmation !== null) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await postResetPassword({ token, password });

      setIsSuccess(true);
      redirectToUrl(
        resolveAuthReturnUrl({ returnTo: result.returnTo, previousUrl }),
      );
    } catch (error) {
      if (isAuthTokenError(error)) {
        setTokenErrorMessage(resolveAuthErrorMessage(error));
      } else {
        setErrorMessage(resolveAuthErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (token === null || token === '' || tokenErrorMessage !== null) {
    const message = tokenErrorMessage ?? AUTH_ERROR_MESSAGES.invalidToken;

    return (
      <section
        aria-label="Restablecer contraseña"
        className="mx-auto w-full max-w-md px-4 py-10 md:py-14"
      >
        <div className="flex flex-col gap-4 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground sm:p-6">
          <h1 className="font-display text-2xl font-bold text-card-foreground">
            Restablecer contraseña
          </h1>
          <p role="alert" className="text-sm text-destructive">
            {message}
          </p>
          <Link className={SECONDARY_LINK_CLASS} to={recoveryPath}>
            Solicitar nueva recuperación
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Restablecer contraseña"
      className="mx-auto w-full max-w-md px-4 py-10 md:py-14"
    >
      <div className="flex flex-col gap-4 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground sm:p-6">
        <h1 className="font-display text-2xl font-bold text-card-foreground">
          Restablecer contraseña
        </h1>

        {isSuccess ? (
          <p role="status" className="text-sm text-card-foreground">
            Actualizamos tu contraseña. Redirigiendo…
          </p>
        ) : null}

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          noValidate
        >
          <PasswordFields
            password={password}
            confirmation={confirmation}
            onPasswordChange={handlePasswordChange}
            onConfirmationChange={handleConfirmationChange}
            passwordError={errors.password}
            confirmationError={errors.confirmation}
            passwordLabel="Nueva contraseña"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className={PRIMARY_BUTTON_CLASS}
          >
            {isSubmitting ? 'Guardando…' : 'Guardar contraseña'}
          </button>

          {errorMessage !== null ? (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
