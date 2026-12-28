import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordForm } from './ForgotPasswordForm';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('ForgotPasswordForm', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts email and return_to and confirms a 202 response', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 202 }));
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    render(<ForgotPasswordForm previousUrl={previousUrl} onGoToLogin={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Se enviaron las instrucciones para restablecer tu contraseña.',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/password/forgot',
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
      email: 'ana@example.com',
      return_to: `${window.location.origin}${previousUrl}`,
    });
  });

  it('shows the explicit 404 message and keeps the entered email', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}, 404));

    render(<ForgotPasswordForm previousUrl="/" onGoToLogin={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'missing@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No existe una cuenta con ese correo.',
    );
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('missing@example.com');
  });

  it('shows a general error on 503 and allows retrying', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    render(<ForgotPasswordForm previousUrl="/" onGoToLogin={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos completar la solicitud. Intentá de nuevo.',
    );
    expect(screen.getByRole('button', { name: 'Enviar instrucciones' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('prevents duplicate submissions while sending', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    let resolveFetch: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);

    render(<ForgotPasswordForm previousUrl="/" onGoToLogin={vi.fn()} />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }));

    const busyButton = screen.getByRole('button', { name: 'Enviando…' });

    expect(busyButton).toBeDisabled();
    await user.click(busyButton);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(new Response(null, { status: 202 }));
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('returns to login from the secondary action', async () => {
    const user = userEvent.setup();
    const onGoToLogin = vi.fn();

    render(<ForgotPasswordForm previousUrl="/" onGoToLogin={onGoToLogin} />);
    await user.click(screen.getByRole('button', { name: 'Volver a iniciar sesión' }));

    expect(onGoToLogin).toHaveBeenCalledTimes(1);
  });
});
