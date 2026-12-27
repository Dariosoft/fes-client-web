import { describe, expect, it } from 'vitest';
import {
  AUTH_VALIDATION_MESSAGES,
  validatePassword,
  validatePasswordConfirmation,
  validatePhone,
} from './auth-validation';

describe('auth-validation', () => {
  it('requires at least 8 characters for the password', () => {
    expect(validatePassword('1234567')).toBe(
      'La contraseña debe tener al menos 8 caracteres.',
    );
    expect(validatePassword('12345678')).toBeNull();
    expect(validatePassword('a'.repeat(128))).toBeNull();
  });

  it('requires the password confirmation to match', () => {
    expect(validatePasswordConfirmation('secret12', 'secret12')).toBeNull();
    expect(validatePasswordConfirmation('secret12', 'secret13')).toBe(
      'Las contraseñas no coinciden.',
    );
  });

  it('accepts an empty phone and rejects more than 30 characters', () => {
    expect(validatePhone('')).toBeNull();
    expect(validatePhone('a'.repeat(30))).toBeNull();
    expect(validatePhone('a'.repeat(31))).toBe(
      'El teléfono no puede superar los 30 caracteres.',
    );
    expect(validatePhone('+54 (11) 5555-0000')).toBeNull();
    expect(AUTH_VALIDATION_MESSAGES.phoneTooLong).toBe(
      'El teléfono no puede superar los 30 caracteres.',
    );
  });
});
