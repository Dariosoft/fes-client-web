import { useId, useState, type FormEvent } from 'react';
import { hasAccountErrorCode } from '../../../shared/api/account/account-http';
import { ACCOUNT_ERROR_CODES } from '../../../shared/api/account/constants';
import { postRegister } from '../../../shared/api/account/post-register/post-register';
import { PasswordFields } from '../../../shared/components/PasswordFields/PasswordFields';
import { ResendVerification } from '../../../shared/components/ResendVerification/ResendVerification';
import { resolveAuthErrorMessage } from '../../../shared/lib/auth-error-messages/auth-error-messages';
import {
  validatePassword,
  validatePasswordConfirmation,
  validatePhone,
} from '../../../shared/lib/auth-validation/auth-validation';

export type RegisterFormProps = {
  previousUrl: string;
  onGoToLogin: () => void;
  onGoToForgotPassword: () => void;
};

const FIELD_CLASS =
  'min-h-11 w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const LABEL_CLASS = 'text-sm font-semibold text-card-foreground';

const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none';

const SECONDARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border-2 border-border bg-transparent px-4 text-sm font-bold text-card-foreground transition-colors duration-200 ease-out hover:bg-card-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

type FieldErrors = {
  password: string | null;
  confirmation: string | null;
  phone: string | null;
};

export function RegisterForm({
  previousUrl,
  onGoToLogin,
  onGoToForgotPassword,
}: RegisterFormProps) {
  const nameId = useId();
  const surnameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [phone, setPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({
    password: null,
    confirmation: null,
    phone: null,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEmailExisting, setIsEmailExisting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  function clearGeneralError() {
    setErrorMessage(null);
    setIsEmailExisting(false);
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setFieldErrors((current) => ({ ...current, password: null }));
    clearGeneralError();
  }

  function handleConfirmationChange(value: string) {
    setConfirmation(value);
    setFieldErrors((current) => ({ ...current, confirmation: null }));
    clearGeneralError();
  }

  function handlePhoneChange(value: string) {
    setPhone(value);
    setFieldErrors((current) => ({ ...current, phone: null }));
    clearGeneralError();
  }

  function validateFields(): boolean {
    const nextErrors: FieldErrors = {
      password: validatePassword(password),
      confirmation: validatePasswordConfirmation(password, confirmation),
      phone: validatePhone(phone),
    };

    setFieldErrors(nextErrors);

    return (
      nextErrors.password === null &&
      nextErrors.confirmation === null &&
      nextErrors.phone === null
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting || !validateFields()) {
      return;
    }

    setIsSubmitting(true);
    clearGeneralError();

    try {
      await postRegister({
        name,
        surname,
        email,
        password,
        phone,
        returnTo: previousUrl,
      });
      setIsSuccess(true);
    } catch (error) {
      setErrorMessage(resolveAuthErrorMessage(error));
      setIsEmailExisting(
        hasAccountErrorCode(error, ACCOUNT_ERROR_CODES.emailAlreadyExists),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSuccess) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold text-card-foreground">Crear cuenta</h2>
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border-2 border-border bg-card p-3 text-sm text-card-foreground"
        >
          Tu cuenta fue creada. Revisá tu correo electrónico para verificarla.
        </p>
        <ResendVerification email={email} returnTo={previousUrl} />
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      noValidate
    >
      <h2 className="font-display text-xl font-bold text-card-foreground">Crear cuenta</h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={nameId} className={LABEL_CLASS}>
            Nombre
          </label>
          <input
            id={nameId}
            name="name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearGeneralError();
            }}
            autoComplete="given-name"
            required
            className={FIELD_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={surnameId} className={LABEL_CLASS}>
            Apellido
          </label>
          <input
            id={surnameId}
            name="surname"
            type="text"
            value={surname}
            onChange={(event) => {
              setSurname(event.target.value);
              clearGeneralError();
            }}
            autoComplete="family-name"
            required
            className={FIELD_CLASS}
          />
        </div>
      </div>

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
            clearGeneralError();
          }}
          autoComplete="email"
          required
          className={FIELD_CLASS}
        />
      </div>

      <PasswordFields
        password={password}
        confirmation={confirmation}
        onPasswordChange={handlePasswordChange}
        onConfirmationChange={handleConfirmationChange}
        passwordError={fieldErrors.password}
        confirmationError={fieldErrors.confirmation}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={phoneId} className={LABEL_CLASS}>
          Teléfono (opcional)
        </label>
        <input
          id={phoneId}
          name="phone"
          type="tel"
          value={phone}
          onChange={(event) => handlePhoneChange(event.target.value)}
          autoComplete="tel"
          className={FIELD_CLASS}
        />
        {fieldErrors.phone !== null ? (
          <p role="alert" className="text-sm text-destructive">
            {fieldErrors.phone}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className={PRIMARY_BUTTON_CLASS}
      >
        {isSubmitting ? 'Creando cuenta…' : 'Crear mi cuenta'}
      </button>

      {errorMessage !== null ? (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
          {isEmailExisting ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                className={SECONDARY_BUTTON_CLASS}
                onClick={onGoToLogin}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                className={SECONDARY_BUTTON_CLASS}
                onClick={onGoToForgotPassword}
              >
                Recuperar contraseña
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
