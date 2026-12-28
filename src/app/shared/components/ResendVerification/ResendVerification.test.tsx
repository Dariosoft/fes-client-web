import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResendVerification } from './ResendVerification';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('ResendVerification', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('reuses the provided email and posts email with return_to', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 202 }));

    render(
      <ResendVerification email="ana@example.com" returnTo="/shop/bazar-b7k2m9#top" />,
    );

    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
    expect(screen.queryByLabelText('Correo electrónico')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Se enviaron las instrucciones para verificar tu correo.',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/verify-email/resend',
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
      return_to: `${window.location.origin}/shop/bazar-b7k2m9#top`,
    });
  });

  it('asks for the email when it is not provided', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 202 }));

    render(<ResendVerification returnTo="/" />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'unknown@example.com');
    await user.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    await screen.findByRole('status');
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toEqual({
      email: 'unknown@example.com',
      return_to: `${window.location.origin}/`,
    });
  });

  it('prevents duplicate submissions while a request is in flight', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    let resolveFetch: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);

    render(<ResendVerification email="ana@example.com" returnTo="/" />);

    const button = screen.getByRole('button', { name: 'Reenviar verificación' });

    await user.click(button);
    const busyButton = screen.getByRole('button', { name: 'Enviando…' });

    expect(busyButton).toBeDisabled();
    expect(busyButton).toHaveAttribute('aria-busy', 'true');

    await user.click(busyButton);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(new Response(null, { status: 202 }));
    expect(
      await screen.findByRole('button', { name: 'Reenviar verificación' }),
    ).toBeEnabled();
  });

  it('shows a general error on 503 and allows retrying', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    render(<ResendVerification email="ana@example.com" returnTo="/" />);

    await user.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos completar la solicitud. Intentá de nuevo.',
    );
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Se enviaron las instrucciones para verificar tu correo.',
    );
  });
});
