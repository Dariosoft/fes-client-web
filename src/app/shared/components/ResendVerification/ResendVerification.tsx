import { useId, useState, type FormEvent } from 'react';
import { postResendVerification } from '../../api/account/post-resend-verification/post-resend-verification';
import { resolveAuthErrorMessage } from '../../lib/auth-error-messages/auth-error-messages';

export const RESEND_VERIFICATION_COPY = {
  label: 'Correo electrónico',
  submit: 'Reenviar verificación',
  submitting: 'Enviando…',
  success: 'Se enviaron las instrucciones para verificar tu correo.',
} as const;

type Feedback = {
  tone: 'success' | 'error';
  message: string;
};

export type ResendVerificationProps = {
  email?: string | null;
  returnTo: string;
};

const FIELD_CLASS =
  'min-h-11 w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const SECONDARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border-2 border-border bg-transparent px-4 text-sm font-bold text-card-foreground transition-colors duration-200 ease-out hover:bg-card-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none';

export function ResendVerification({ email = null, returnTo }: ResendVerificationProps) {
  const inputId = useId();
  const fixedEmail = email !== null && email !== '' ? email : null;
  const [emailValue, setEmailValue] = useState(fixedEmail ?? '');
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
      await postResendVerification({
        email: fixedEmail ?? emailValue,
        returnTo,
      });
      setFeedback({ tone: 'success', message: RESEND_VERIFICATION_COPY.success });
    } catch (error) {
      setFeedback({ tone: 'error', message: resolveAuthErrorMessage(error) });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      noValidate
    >
      {fixedEmail !== null ? (
        <p className="text-sm text-card-foreground">
          <span className="sr-only">{RESEND_VERIFICATION_COPY.label}: </span>
          {fixedEmail}
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-sm font-semibold text-card-foreground">
            {RESEND_VERIFICATION_COPY.label}
          </label>
          <input
            id={inputId}
            name="email"
            type="email"
            value={emailValue}
            onChange={(event) => setEmailValue(event.target.value)}
            autoComplete="email"
            required
            className={FIELD_CLASS}
          />
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className={SECONDARY_BUTTON_CLASS}
      >
        {isSubmitting
          ? RESEND_VERIFICATION_COPY.submitting
          : RESEND_VERIFICATION_COPY.submit}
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
