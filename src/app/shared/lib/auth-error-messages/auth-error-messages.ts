import { AccountApiError, hasAccountErrorCode } from '../../api/account/account-http';
import { ACCOUNT_ERROR_CODES, type AccountErrorCode } from '../../api/account/constants';

export const AUTH_ERROR_MESSAGES = {
  invalidCredentials: 'El correo o la contraseña no son correctos.',
  emailNotVerified: 'Tenés que verificar tu correo electrónico antes de iniciar sesión.',
  emailAlreadyExists: 'Este correo ya tiene una cuenta.',
  invalidToken: 'El enlace no es válido.',
  expiredToken: 'El enlace expiró.',
  accountNotFound: 'No existe una cuenta con ese correo.',
  general: 'No pudimos completar la solicitud. Intentá de nuevo.',
} as const;

function messageForCode(code: AccountErrorCode | null): string | null {
  switch (code) {
    case ACCOUNT_ERROR_CODES.invalidCredentials:
      return AUTH_ERROR_MESSAGES.invalidCredentials;
    case ACCOUNT_ERROR_CODES.emailNotVerified:
      return AUTH_ERROR_MESSAGES.emailNotVerified;
    case ACCOUNT_ERROR_CODES.emailAlreadyExists:
      return AUTH_ERROR_MESSAGES.emailAlreadyExists;
    case ACCOUNT_ERROR_CODES.invalidToken:
      return AUTH_ERROR_MESSAGES.invalidToken;
    case ACCOUNT_ERROR_CODES.expiredToken:
      return AUTH_ERROR_MESSAGES.expiredToken;
    default:
      return null;
  }
}

export function isAuthTokenError(error: unknown): boolean {
  return (
    hasAccountErrorCode(error, ACCOUNT_ERROR_CODES.invalidToken) ||
    hasAccountErrorCode(error, ACCOUNT_ERROR_CODES.expiredToken)
  );
}

export function resolveAuthErrorMessage(error: unknown): string {
  if (error instanceof AccountApiError) {
    const codeMessage = messageForCode(error.code);

    if (codeMessage !== null) {
      return codeMessage;
    }

    if (error.status === 404) {
      return AUTH_ERROR_MESSAGES.accountNotFound;
    }

    if (error.status === 400 && error.backendMessage !== null) {
      return error.backendMessage;
    }
  }

  return AUTH_ERROR_MESSAGES.general;
}
