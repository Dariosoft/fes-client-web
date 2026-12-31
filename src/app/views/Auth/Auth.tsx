import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AUTH_MODE_FORGOT_VALUE,
  AUTH_MODE_QUERY_PARAM,
  DEFAULT_AUTH_RETURN_URL,
  readAuthReturnTarget,
  redirectToUrl,
  resolveAuthReturnUrl,
} from '../../shared/lib/auth-return-url/auth-return-url';
import { ForgotPasswordForm } from './components/ForgotPasswordForm';
import { GoogleLoginButton } from './components/GoogleLoginButton';
import { LoginForm } from './components/LoginForm';
import { RegisterForm } from './components/RegisterForm';
import { AUTH_COPY, AUTH_MODES, type AuthMode } from './constants';

const MODE_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border-2 px-3 text-sm font-bold transition-colors duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

const ACTIVE_MODE_BUTTON_CLASS =
  'border-primary bg-primary text-on-primary hover:bg-primary/90';

const INACTIVE_MODE_BUTTON_CLASS =
  'border-border bg-transparent text-card-foreground hover:bg-card-foreground/10';

const CANCEL_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border-2 border-border bg-transparent px-4 text-sm font-bold text-card-foreground transition-colors duration-200 ease-out hover:bg-card-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

function readInitialMode(search: string): AuthMode {
  const params = new URLSearchParams(search);

  return params.get(AUTH_MODE_QUERY_PARAM) === AUTH_MODE_FORGOT_VALUE
    ? AUTH_MODES.forgot
    : AUTH_MODES.login;
}

export function Auth() {
  const location = useLocation();
  const previousUrl = useMemo(
    () => readAuthReturnTarget(location.state, location.search) ?? DEFAULT_AUTH_RETURN_URL,
    [location.state, location.search],
  );
  const [mode, setMode] = useState<AuthMode>(() => readInitialMode(location.search));

  function handleCancel() {
    redirectToUrl(resolveAuthReturnUrl({ previousUrl }));
  }

  return (
    <section
      aria-label={AUTH_COPY.title}
      className="mx-auto w-full max-w-md px-4 py-10 md:py-14"
    >
      <div className="flex flex-col gap-6 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground sm:p-6">
        <h1 className="font-display text-2xl font-bold text-card-foreground">
          {AUTH_COPY.title}
        </h1>

        <nav
          aria-label="Opciones de autenticación"
          className="grid grid-cols-2 gap-2"
        >
          <button
            type="button"
            aria-pressed={mode === AUTH_MODES.login}
            className={`${MODE_BUTTON_CLASS} ${
              mode === AUTH_MODES.login
                ? ACTIVE_MODE_BUTTON_CLASS
                : INACTIVE_MODE_BUTTON_CLASS
            }`}
            onClick={() => setMode(AUTH_MODES.login)}
          >
            {AUTH_COPY.loginTab}
          </button>
          <button
            type="button"
            aria-pressed={mode === AUTH_MODES.register}
            className={`${MODE_BUTTON_CLASS} ${
              mode === AUTH_MODES.register
                ? ACTIVE_MODE_BUTTON_CLASS
                : INACTIVE_MODE_BUTTON_CLASS
            }`}
            onClick={() => setMode(AUTH_MODES.register)}
          >
            {AUTH_COPY.registerTab}
          </button>
        </nav>

        {mode === AUTH_MODES.login ? (
          <LoginForm
            previousUrl={previousUrl}
            onForgotPassword={() => setMode(AUTH_MODES.forgot)}
          />
        ) : null}

        {mode === AUTH_MODES.register ? (
          <RegisterForm
            previousUrl={previousUrl}
            onGoToLogin={() => setMode(AUTH_MODES.login)}
            onGoToForgotPassword={() => setMode(AUTH_MODES.forgot)}
          />
        ) : null}

        {mode === AUTH_MODES.forgot ? (
          <ForgotPasswordForm
            previousUrl={previousUrl}
            onGoToLogin={() => setMode(AUTH_MODES.login)}
          />
        ) : null}

        <p className="text-center text-sm font-medium text-card-muted-foreground">
          {AUTH_COPY.googleDivider}
        </p>

        <GoogleLoginButton previousUrl={previousUrl} />

        <button type="button" className={CANCEL_BUTTON_CLASS} onClick={handleCancel}>
          {AUTH_COPY.cancel}
        </button>
      </div>
    </section>
  );
}
