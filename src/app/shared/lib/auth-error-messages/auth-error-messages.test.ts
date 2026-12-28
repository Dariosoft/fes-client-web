import { describe, expect, it } from 'vitest';
import { AccountApiError } from '../../api/account/account-http';
import { ACCOUNT_ERROR_CODES } from '../../api/account/constants';
import {
  AUTH_ERROR_MESSAGES,
  isAuthTokenError,
  resolveAuthErrorMessage,
} from './auth-error-messages';

describe('auth-error-messages', () => {
  it.each([
    [ACCOUNT_ERROR_CODES.invalidCredentials, 'El correo o la contraseña no son correctos.'],
    [
      ACCOUNT_ERROR_CODES.emailNotVerified,
      'Tenés que verificar tu correo electrónico antes de iniciar sesión.',
    ],
    [ACCOUNT_ERROR_CODES.emailAlreadyExists, 'Este correo ya tiene una cuenta.'],
    [ACCOUNT_ERROR_CODES.invalidToken, 'El enlace no es válido.'],
    [ACCOUNT_ERROR_CODES.expiredToken, 'El enlace expiró.'],
  ])('translates the code %s', (code, expected) => {
    expect(resolveAuthErrorMessage(new AccountApiError(400, code))).toBe(expected);
  });

  it('translates 404 to the explicit unknown account message', () => {
    expect(resolveAuthErrorMessage(new AccountApiError(404, null))).toBe(
      'No existe una cuenta con ese correo.',
    );
  });

  it('shows the backend validation message on 400', () => {
    expect(
      resolveAuthErrorMessage(
        new AccountApiError(
          400,
          ACCOUNT_ERROR_CODES.validationError,
          'El nombre debe tener entre 1 y 80 caracteres.',
        ),
      ),
    ).toBe('El nombre debe tener entre 1 y 80 caracteres.');
  });

  it('returns the general retryable message for 503 and other failures', () => {
    expect(resolveAuthErrorMessage(new AccountApiError(503, null))).toBe(
      'No pudimos completar la solicitud. Intentá de nuevo.',
    );
    expect(resolveAuthErrorMessage(new AccountApiError(500, null))).toBe(
      AUTH_ERROR_MESSAGES.general,
    );
    expect(resolveAuthErrorMessage(new Error('technical detail 500'))).toBe(
      AUTH_ERROR_MESSAGES.general,
    );
    expect(resolveAuthErrorMessage('unexpected')).toBe(AUTH_ERROR_MESSAGES.general);
  });

  it('identifies invalid and expired token errors', () => {
    expect(isAuthTokenError(new AccountApiError(400, ACCOUNT_ERROR_CODES.invalidToken))).toBe(
      true,
    );
    expect(isAuthTokenError(new AccountApiError(400, ACCOUNT_ERROR_CODES.expiredToken))).toBe(
      true,
    );
    expect(
      isAuthTokenError(new AccountApiError(400, ACCOUNT_ERROR_CODES.invalidCredentials)),
    ).toBe(false);
    expect(isAuthTokenError(new Error('network'))).toBe(false);
  });

  it('does not expose technical details in the general message', () => {
    const message = resolveAuthErrorMessage(new Error('ECONNREFUSED'));

    expect(message).not.toContain('ECONNREFUSED');
    expect(message).not.toContain('status');
  });
});
