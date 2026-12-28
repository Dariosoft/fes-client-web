import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterForm } from './RegisterForm';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nombre'), 'Ana');
  await user.type(screen.getByLabelText('Apellido'), 'Pérez');
  await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
  await user.type(screen.getByLabelText('Contraseña'), 'secret12');
  await user.type(screen.getByLabelText('Confirmar contraseña'), 'secret12');
}

describe('RegisterForm', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('registers with return_to, shows confirmation and offers resending', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({}, 201));
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    render(
      <RegisterForm
        previousUrl={previousUrl}
        onGoToLogin={vi.fn()}
        onGoToForgotPassword={vi.fn()}
      />,
    );

    await fillRequiredFields(user);
    await user.type(screen.getByLabelText('Teléfono (opcional)'), '+54 11 5555-0000');
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Tu cuenta fue creada. Revisá tu correo electrónico para verificarla.',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/register',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': 'test-csrf-token',
        },
      }),
    );
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toEqual({
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.com',
      password: 'secret12',
      phone: '+54 11 5555-0000',
      return_to: `${window.location.origin}${previousUrl}`,
    });
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reenviar verificación' }),
    ).toBeInTheDocument();
  });

  it('omits an empty phone from the request', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({}, 201));

    render(
      <RegisterForm previousUrl="/" onGoToLogin={vi.fn()} onGoToForgotPassword={vi.fn()} />,
    );

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    await screen.findByRole('status');
    const body = parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body);

    expect(body).not.toHaveProperty('phone');
  });

  it('blocks invalid passwords, confirmation and phone without calling the API', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    render(
      <RegisterForm previousUrl="/" onGoToLogin={vi.fn()} onGoToForgotPassword={vi.fn()} />,
    );

    await user.type(screen.getByLabelText('Nombre'), 'Ana');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'short');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'other');
    await user.type(screen.getByLabelText('Teléfono (opcional)'), 'a'.repeat(31));
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'La contraseña debe tener al menos 8 caracteres.',
      'Las contraseñas no coinciden.',
      'El teléfono no puede superar los 30 caracteres.',
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts a 30-character phone', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({}, 201));

    render(
      <RegisterForm previousUrl="/" onGoToLogin={vi.fn()} onGoToForgotPassword={vi.fn()} />,
    );

    await fillRequiredFields(user);
    await user.type(screen.getByLabelText('Teléfono (opcional)'), '1'.repeat(30));
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    await screen.findByRole('status');
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toMatchObject({
      phone: '1'.repeat(30),
    });
  });

  it('shows a single existing email notice with login and recovery actions', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const onGoToLogin = vi.fn();
    const onGoToForgotPassword = vi.fn();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ code: 'EMAIL_ALREADY_EXISTS' }, 409),
    );

    render(
      <RegisterForm
        previousUrl="/"
        onGoToLogin={onGoToLogin}
        onGoToForgotPassword={onGoToForgotPassword}
      />,
    );

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este correo ya tiene una cuenta.',
    );
    expect(screen.getAllByRole('alert')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    await user.click(screen.getByRole('button', { name: 'Recuperar contraseña' }));

    expect(onGoToLogin).toHaveBeenCalledTimes(1);
    expect(onGoToForgotPassword).toHaveBeenCalledTimes(1);
  });

  it('shows the backend validation error message', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          error: 'VALIDATION_ERROR',
          message: 'El nombre debe tener entre 1 y 80 caracteres.',
        },
        400,
      ),
    );

    render(
      <RegisterForm previousUrl="/" onGoToLogin={vi.fn()} onGoToForgotPassword={vi.fn()} />,
    );

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El nombre debe tener entre 1 y 80 caracteres.',
    );
  });

  it('keeps the form data after a general error and allows retrying', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(jsonResponse({}, 201));

    render(
      <RegisterForm previousUrl="/" onGoToLogin={vi.fn()} onGoToForgotPassword={vi.fn()} />,
    );

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos completar la solicitud. Intentá de nuevo.',
    );
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('secret12');

    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('prevents duplicate submissions while registering', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    let resolveFetch: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);

    render(
      <RegisterForm previousUrl="/" onGoToLogin={vi.fn()} onGoToForgotPassword={vi.fn()} />,
    );

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));

    const busyButton = screen.getByRole('button', { name: 'Creando cuenta…' });

    expect(busyButton).toBeDisabled();
    await user.click(busyButton);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(jsonResponse({}, 201));
    expect(
      await screen.findByRole('button', { name: 'Reenviar verificación' }),
    ).toBeInTheDocument();
  });
});
