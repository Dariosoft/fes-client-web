import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { redirectToUrl } from '../../shared/lib/auth-return-url/auth-return-url';
import { VerifyEmail } from './VerifyEmail';

vi.mock('../../shared/lib/auth-return-url/auth-return-url', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../shared/lib/auth-return-url/auth-return-url')>();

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

function renderVerifyEmail(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <VerifyEmail />
    </MemoryRouter>,
  );
}

describe('VerifyEmail', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('verifies the token and prioritizes the returned return_to', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    let resolveFetch: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';
    const returnedUrl = '/shop/bazar-b7k2m9?page=3#detalle';

    renderVerifyEmail(
      `/auth/verify-email?token=token-123&previous_url=${encodeURIComponent(previousUrl)}`,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Verificando tu correo…');
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        'http://api.friendly-e-shop.test/accounts/verify-email',
        expect.objectContaining({
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': 'test-csrf-token',
          },
        }),
      ),
    );
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toEqual({
      token: 'token-123',
    });

    resolveFetch(jsonResponse({ return_to: returnedUrl }));

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(returnedUrl));
  });

  it('falls back to previous_url and then to the storefront root', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}))
      .mockResolvedValueOnce(jsonResponse({}));

    const first = renderVerifyEmail(
      `/auth/verify-email?token=token-123&previous_url=${encodeURIComponent(previousUrl)}`,
    );

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(previousUrl));
    first.unmount();

    renderVerifyEmail('/auth/verify-email?token=token-123');

    await waitFor(() => expect(redirectToUrl).toHaveBeenLastCalledWith('/'));
  });

  it('does not call the API without a token and offers resending the verification', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9?page=2';
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 202 }));

    renderVerifyEmail(
      `/auth/verify-email?previous_url=${encodeURIComponent(previousUrl)}`,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('El enlace no es válido.');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(redirectToUrl).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    await screen.findByRole('status');
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toEqual({
      email: 'ana@example.com',
      return_to: `${window.location.origin}${previousUrl}`,
    });
  });

  it.each([
    ['INVALID_TOKEN', 'El enlace no es válido.'],
    ['EXPIRED_TOKEN', 'El enlace expiró.'],
  ])('shows %s and offers resending with the return URL', async (code, message) => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9#ofertas';
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ code }, 400))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    renderVerifyEmail(
      `/auth/verify-email?token=token-123&previous_url=${encodeURIComponent(previousUrl)}`,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(redirectToUrl).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(parsedRequestBody(fetchMock.mock.calls[1]?.[1]?.body)).toEqual({
      email: 'ana@example.com',
      return_to: `${window.location.origin}${previousUrl}`,
    });
  });

  it('shows a general error and retries the verification', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(jsonResponse({ return_to: '/shop/bazar-b7k2m9' }));

    renderVerifyEmail('/auth/verify-email?token=token-123');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos completar la solicitud. Intentá de nuevo.',
    );
    expect(redirectToUrl).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() =>
      expect(redirectToUrl).toHaveBeenCalledWith('/shop/bazar-b7k2m9'),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
