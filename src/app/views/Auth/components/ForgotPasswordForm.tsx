import { useId, useState, type FormEvent } from 'react';
import { postForgotPassword } from '../../../shared/api/account/post-forgot-password/post-forgot-password';
import { resolveAuthErrorMessage } from '../../../shared/lib/auth-error-messages/auth-error-messages';

export type ForgotPasswordFormProps = {
  previousUrl: string;
  onGoToLogin: () => void;
};

type Feedback = {
  tone: 'success' | 'error';
  message: string;
};

const FIELD_CLASS =
  'min-h-11 w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const LABEL_CLASS = 'text-sm font-semibold text-card-foreground';

const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none';

const LINK_BUTTON_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center self-start rounded-xl bg-transparent px-1 text-sm font-semibold text-highlight underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export function ForgotPasswordForm({
  previousUrl,
  onGoToLogin,
}: ForgotPasswordFormProps) {
  const emailId = useId();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await postForgotPassword({ email, returnTo: previousUrl });
      setFeedback({
        tone: 'success',
        message: 'Se enviaron las instrucciones para restablecer tu contraseña.',
      });
    } catch (error) {
      setFeedback({ tone: 'error', message: resolveAuthErrorMessage(error) });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      noValidate
    >
      <h2 className="font-display text-xl font-bold text-card-foreground">
        Recuperar contraseña
      </h2>
      <p className="text-sm text-card-muted-foreground">
        Ingresá el correo de tu cuenta y te enviaremos las instrucciones para restablecer
        la contraseña.
      </p>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={emailId} className={LABEL_CLASS}>
          Correo electrónico
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setFeedback(null);
          }}
          autoComplete="email"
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
        {isSubmitting ? 'Enviando…' : 'Enviar instrucciones'}
      </button>

      <button type="button" className={LINK_BUTTON_CLASS} onClick={onGoToLogin}>
        Volver a iniciar sesión
      </button>

      {feedback !== null ? (
        <p
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={
            feedback.tone === 'error'
              ? 'text-sm text-destructive'
              : 'text-sm text-card-foreground'
          }
        >
          {feedback.message}
        </p>
      ) : null}
    </form>
  );
}
