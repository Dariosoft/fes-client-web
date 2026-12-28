import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { redirectToUrl } from '../../../shared/lib/auth-return-url/auth-return-url';
import { LoginForm } from './LoginForm';

vi.mock('../../../shared/lib/auth-return-url/auth-return-url', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../../shared/lib/auth-return-url/auth-return-url')
    >();

  return { ...actual, redirectToUrl: vi.fn() };
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('LoginForm', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('logs in without return_to and navigates to previous_url', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ authenticated: true }));
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    render(<LoginForm previousUrl={previousUrl} onForgotPassword={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret12');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(previousUrl));
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': 'test-csrf-token',
        },
      }),
    );
    const body = parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body);

    expect(body).toEqual({ email: 'ana@example.com', password: 'secret12' });
    expect(body).not.toHaveProperty('return_to');
  });

  it('shows invalid credentials without revealing the failing field', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ code: 'INVALID_CREDENTIALS' }, 401),
    );

    render(<LoginForm previousUrl="/" onForgotPassword={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El correo o la contraseña no son correctos.',
    );
    expect(redirectToUrl).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@example.com');
  });

  it('blocks an unverified account and offers resending the verification', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ code: 'EMAIL_NOT_VERIFIED' }, 403))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));
    const previousUrl = '/shop/bazar-b7k2m9?page=2';

    render(<LoginForm previousUrl={previousUrl} onForgotPassword={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret12');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tenés que verificar tu correo electrónico antes de iniciar sesión.',
    );
    expect(redirectToUrl).not.toHaveBeenCalled();

    const resendEmail = screen.getByLabelText('Correo electrónico');

    expect(resendEmail).toHaveValue('ana@example.com');
    await user.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Se enviaron las instrucciones para verificar tu correo.',
    );
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      'http://api.friendly-e-shop.test/accounts/verify-email/resend',
    );
    expect(parsedRequestBody(fetchMock.mock.calls[1]?.[1]?.body)).toEqual({
      email: 'ana@example.com',
      return_to: `${window.location.origin}${previousUrl}`,
    });
  });

  it('shows a general error and keeps the data for retrying', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}, 503));

    render(<LoginForm previousUrl="/" onForgotPassword={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret12');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos completar la solicitud. Intentá de nuevo.',
    );
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('secret12');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();

    render(<LoginForm previousUrl="/" onForgotPassword={vi.fn()} />);

    const password = screen.getByLabelText('Contraseña');

    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(password).toHaveAttribute('type', 'text');
    expect(
      screen.getByRole('button', { name: 'Ocultar contraseña' }),
    ).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));

    expect(password).toHaveAttribute('type', 'password');
  });

  it('calls onForgotPassword from the recovery action', async () => {
    const user = userEvent.setup();
    const onForgotPassword = vi.fn();

    render(<LoginForm previousUrl="/" onForgotPassword={onForgotPassword} />);
    await user.click(screen.getByRole('button', { name: 'Recuperar contraseña' }));

    expect(onForgotPassword).toHaveBeenCalledTimes(1);
  });
});
