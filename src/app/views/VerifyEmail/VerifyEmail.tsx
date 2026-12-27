import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ACCOUNT_PARAMS } from '../../shared/api/account/constants';
import { postVerifyEmail } from '../../shared/api/account/post-verify-email/post-verify-email';
import { ResendVerification } from '../../shared/components/ResendVerification/ResendVerification';
import {
  AUTH_ERROR_MESSAGES,
  isAuthTokenError,
  resolveAuthErrorMessage,
} from '../../shared/lib/auth-error-messages/auth-error-messages';
import {
  DEFAULT_AUTH_RETURN_URL,
  readPreviousUrl,
  redirectToUrl,
  resolveAuthReturnUrl,
} from '../../shared/lib/auth-return-url/auth-return-url';

type VerificationState =
  | { status: 'loading' }
  | { status: 'success' }
  | { status: 'token-error'; message: string }
  | { status: 'error'; message: string }
  | { status: 'no-token' };

const RETRY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

export function VerifyEmail() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const token = searchParams.get(ACCOUNT_PARAMS.token);
  const previousUrl =
    readPreviousUrl(location.state, location.search) ?? DEFAULT_AUTH_RETURN_URL;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<VerificationState>(() =>
    token === null || token === '' ? { status: 'no-token' } : { status: 'loading' },
  );
  const displayState: VerificationState =
    token === null || token === '' ? { status: 'no-token' } : state;
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    if (token === null || token === '') {
      return;
    }

    let cancelled = false;

    postVerifyEmail({ token }).then(
      (result) => {
        if (cancelled) {
          return;
        }

        const destination = resolveAuthReturnUrl({
          returnTo: result.returnTo,
          previousUrl,
        });

        setState({ status: 'success' });
        redirectToUrl(destination);
      },
      (error: unknown) => {
        if (cancelled) {
          return;
        }

        if (isAuthTokenError(error)) {
          setState({ status: 'token-error', message: resolveAuthErrorMessage(error) });
          return;
        }

        setState({ status: 'error', message: resolveAuthErrorMessage(error) });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [token, previousUrl, attempt]);

  return (
    <section
      aria-label="Verificación de correo"
      className="mx-auto w-full max-w-md px-4 py-10 md:py-14"
    >
      <div className="flex flex-col gap-4 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground sm:p-6">
        <h1 className="font-display text-2xl font-bold text-card-foreground">
          Verificación de correo
        </h1>

        {displayState.status === 'loading' ? (
          <p role="status" className="text-sm text-card-foreground">
            Verificando tu correo…
          </p>
        ) : null}

        {displayState.status === 'success' ? (
          <p role="status" className="text-sm text-card-foreground">
            Verificamos tu correo. Redirigiendo…
          </p>
        ) : null}

        {displayState.status === 'no-token' || displayState.status === 'token-error' ? (
          <>
            <p role="alert" className="text-sm text-destructive">
              {displayState.status === 'token-error'
                ? displayState.message
                : AUTH_ERROR_MESSAGES.invalidToken}
            </p>
            <ResendVerification returnTo={previousUrl} />
          </>
        ) : null}

        {displayState.status === 'error' ? (
          <>
            <p role="alert" className="text-sm text-destructive">
              {displayState.message}
            </p>
            <button type="button" className={RETRY_BUTTON_CLASS} onClick={retry}>
              Reintentar
            </button>
          </>
        ) : null}
      </div>
    </section>
  );
}
