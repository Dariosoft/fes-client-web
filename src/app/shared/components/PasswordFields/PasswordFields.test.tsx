import { useState, type FormEvent } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  validatePassword,
  validatePasswordConfirmation,
} from '../../lib/auth-validation/auth-validation';
import { PasswordFields } from './PasswordFields';

function PasswordHarness({ onSubmit }: { onSubmit: () => void }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextPasswordError = validatePassword(password);
    const nextConfirmationError = validatePasswordConfirmation(password, confirmation);

    setPasswordError(nextPasswordError);
    setConfirmationError(nextConfirmationError);

    if (nextPasswordError === null && nextConfirmationError === null) {
      onSubmit();
    }
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setPasswordError(null);
  }

  function handleConfirmationChange(value: string) {
    setConfirmation(value);
    setConfirmationError(null);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <PasswordFields
        password={password}
        confirmation={confirmation}
        onPasswordChange={handlePasswordChange}
        onConfirmationChange={handleConfirmationChange}
        passwordError={passwordError}
        confirmationError={confirmationError}
      />
      <button type="submit">Guardar</button>
    </form>
  );
}

describe('PasswordFields', () => {
  it('renders accessible password and confirmation fields', async () => {
    const user = userEvent.setup();
    const onPasswordChange = vi.fn();
    const onConfirmationChange = vi.fn();

    render(
      <PasswordFields
        password="secret12"
        confirmation="secret12"
        onPasswordChange={onPasswordChange}
        onConfirmationChange={onConfirmationChange}
        passwordLabel="Nueva contraseña"
      />,
    );

    const password = screen.getByLabelText('Nueva contraseña');
    const confirmation = screen.getByLabelText('Confirmar contraseña');

    expect(password).toHaveAttribute('type', 'password');
    expect(confirmation).toHaveAttribute('type', 'password');
    expect(password).toHaveValue('secret12');

    await user.type(password, 'x');
    await user.type(confirmation, 'y');

    expect(onPasswordChange).toHaveBeenCalledWith('secret12x');
    expect(onConfirmationChange).toHaveBeenCalledWith('secret12y');
  });

  it('toggles password and confirmation visibility independently', async () => {
    const user = userEvent.setup();

    render(
      <PasswordFields
        password="secret12"
        confirmation="secret12"
        onPasswordChange={vi.fn()}
        onConfirmationChange={vi.fn()}
      />,
    );

    const password = screen.getByLabelText('Contraseña');
    const confirmation = screen.getByLabelText('Confirmar contraseña');

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(password).toHaveAttribute('type', 'text');
    expect(confirmation).toHaveAttribute('type', 'password');
    expect(
      screen.getByRole('button', { name: 'Ocultar contraseña' }),
    ).toHaveAttribute('aria-pressed', 'true');

    await user.click(
      screen.getByRole('button', { name: 'Mostrar confirmación de contraseña' }),
    );
    expect(confirmation).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('shows accessible errors and blocks an invalid submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PasswordHarness onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Contraseña'), 'short');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'other');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'La contraseña debe tener al menos 8 caracteres.',
      'Las contraseñas no coinciden.',
    ]);
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Confirmar contraseña')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Contraseña'));
    await user.type(screen.getByLabelText('Contraseña'), 'secret12');
    await user.clear(screen.getByLabelText('Confirmar contraseña'));
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'secret12');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
