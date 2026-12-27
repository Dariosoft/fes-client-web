import { useId, useState, type FormEvent } from 'react';
import { hasAccountErrorCode } from '../../../shared/api/account/account-http';
import { ACCOUNT_ERROR_CODES } from '../../../shared/api/account/constants';
import { postLogin } from '../../../shared/api/account/post-login/post-login';
import { ResendVerification } from '../../../shared/components/ResendVerification/ResendVerification';
import { resolveAuthErrorMessage } from '../../../shared/lib/auth-error-messages/auth-error-messages';
import {
  redirectToUrl,
  resolveAuthReturnUrl,
} from '../../../shared/lib/auth-return-url/auth-return-url';

export type LoginFormProps = {
  previousUrl: string;
  onForgotPassword: () => void;
};

const FIELD_CLASS =
  'min-h-11 w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const LABEL_CLASS = 'text-sm font-semibold text-card-foreground';

const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none';

const LINK_BUTTON_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center self-start rounded-xl bg-transparent px-1 text-sm font-semibold text-highlight underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export function LoginForm({ previousUrl, onForgotPassword }: LoginFormProps) {
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  function handleEmailChange(value: string) {
    setEmail(value);
    setErrorMessage(null);
    setNeedsVerification(false);
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setErrorMessage(null);
    setNeedsVerification(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setNeedsVerification(false);

    try {
      await postLogin({ email, password });
      redirectToUrl(resolveAuthReturnUrl({ previousUrl }));
    } catch (error) {
      setErrorMessage(resolveAuthErrorMessage(error));
      setNeedsVerification(
        hasAccountErrorCode(error, ACCOUNT_ERROR_CODES.emailNotVerified),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
      >
        <h2 className="font-display text-xl font-bold text-card-foreground">Iniciar sesión</h2>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={emailId} className={LABEL_CLASS}>
            Correo electrónico
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            value={email}
            onChange={(event) => handleEmailChange(event.target.value)}
            autoComplete="email"
            required
            className={FIELD_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={passwordId} className={LABEL_CLASS}>
            Contraseña
          </label>
          <input
            id={passwordId}
            name="password"
            type="password"
            value={password}
            onChange={(event) => handlePasswordChange(event.target.value)}
            autoComplete="current-password"
            required
            className={FIELD_CLASS}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className={PRIMARY_BUTTON_CLASS}
        >
          {isSubmitting ? 'Ingresando…' : 'Entrar'}
        </button>

        <button type="button" className={LINK_BUTTON_CLASS} onClick={onForgotPassword}>
          Recuperar contraseña
        </button>

        {errorMessage !== null ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
        ) : null}
      </form>

      {needsVerification ? (
        <div className="flex flex-col gap-3 rounded-xl border-2 border-border bg-card p-3">
          <ResendVerification key={email} email={email} returnTo={previousUrl} />
        </div>
      ) : null}
    </div>
  );
}
