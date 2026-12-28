import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { redirectToUrl } from '../../shared/lib/auth-return-url/auth-return-url';
import { ResetPassword } from './ResetPassword';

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

function renderResetPassword(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ResetPassword />
    </MemoryRouter>,
  );
}

async function fillPasswords(
  user: ReturnType<typeof userEvent.setup>,
  password = 'secret12',
  confirmation = 'secret12',
) {
  await user.type(screen.getByLabelText('Nueva contraseña'), password);
  await user.type(screen.getByLabelText('Confirmar contraseña'), confirmation);
}

describe('ResetPassword', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts token and password, then redirects to the returned return_to', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ return_to: '/shop/returned?page=2#datos' }));
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    renderResetPassword(
      `/auth/reset-password?token=reset-token&previous_url=${encodeURIComponent(previousUrl)}`,
    );

    await fillPasswords(user);
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    await waitFor(() =>
      expect(redirectToUrl).toHaveBeenCalledWith('/shop/returned?page=2#datos'),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/password/reset',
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
      token: 'reset-token',
      password: 'secret12',
    });
  });

  it('falls back to previous_url and then to the storefront root', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}))
      .mockResolvedValueOnce(jsonResponse({}));

    const first = renderResetPassword(
      `/auth/reset-password?token=reset-token&previous_url=${encodeURIComponent(previousUrl)}`,
    );

    await fillPasswords(user);
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(previousUrl));
    first.unmount();

    renderResetPassword('/auth/reset-password?token=reset-token');
    await fillPasswords(user);
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
    await waitFor(() => expect(redirectToUrl).toHaveBeenLastCalledWith('/'));
  });

  it('blocks invalid passwords and confirmation without calling the API', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    renderResetPassword('/auth/reset-password?token=reset-token');

    await fillPasswords(user, 'short', 'other');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'La contraseña debe tener al menos 8 caracteres.',
      'Las contraseñas no coinciden.',
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows an invalid link without a token and links to a new recovery', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    renderResetPassword(
      `/auth/reset-password?previous_url=${encodeURIComponent(previousUrl)}`,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('El enlace no es válido.');
    expect(fetchMock).not.toHaveBeenCalled();
    const link = screen.getByRole('link', { name: 'Solicitar nueva recuperación' });
    const [pathname, query] = (link.getAttribute('href') ?? '').split('?');

    expect(pathname).toBe('/auth');
    expect(new URLSearchParams(query).get('mode')).toBe('forgot');
    expect(new URLSearchParams(query).get('previous_url')).toBe(previousUrl);
  });

  it.each([
    ['INVALID_TOKEN', 'El enlace no es válido.'],
    ['EXPIRED_TOKEN', 'El enlace expiró.'],
  ])('shows %s and offers a new recovery preserving the return URL', async (code, message) => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9?page=2';
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ code }, 400));

    renderResetPassword(
      `/auth/reset-password?token=reset-token&previous_url=${encodeURIComponent(previousUrl)}`,
    );

    await fillPasswords(user);
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(redirectToUrl).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const link = screen.getByRole('link', { name: 'Solicitar nueva recuperación' });
    const params = new URLSearchParams((link.getAttribute('href') ?? '').split('?')[1]);

    expect(params.get('mode')).toBe('forgot');
    expect(params.get('previous_url')).toBe(previousUrl);
  });

  it('shows a general error and retries while keeping the passwords', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(jsonResponse({ return_to: '/shop/bazar-b7k2m9' }));

    renderResetPassword('/auth/reset-password?token=reset-token');

    await fillPasswords(user);
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos completar la solicitud. Intentá de nuevo.',
    );
    expect(screen.getByLabelText('Nueva contraseña')).toHaveValue('secret12');
    expect(screen.getByLabelText('Confirmar contraseña')).toHaveValue('secret12');

    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    await waitFor(() =>
      expect(redirectToUrl).toHaveBeenCalledWith('/shop/bazar-b7k2m9'),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
