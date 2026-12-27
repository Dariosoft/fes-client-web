export const AUTH_PASSWORD_MIN_LENGTH = 8;
export const AUTH_PHONE_MAX_LENGTH = 30;

export const AUTH_VALIDATION_MESSAGES = {
  passwordTooShort: 'La contraseña debe tener al menos 8 caracteres.',
  passwordMismatch: 'Las contraseñas no coinciden.',
  phoneTooLong: 'El teléfono no puede superar los 30 caracteres.',
} as const;

export function validatePassword(password: string): string | null {
  return password.length < AUTH_PASSWORD_MIN_LENGTH
    ? AUTH_VALIDATION_MESSAGES.passwordTooShort
    : null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): string | null {
  return password === confirmation ? null : AUTH_VALIDATION_MESSAGES.passwordMismatch;
}

export function validatePhone(phone: string): string | null {
  if (phone === '') {
    return null;
  }

  return phone.length > AUTH_PHONE_MAX_LENGTH
    ? AUTH_VALIDATION_MESSAGES.phoneTooLong
    : null;
}
