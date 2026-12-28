import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { redirectToUrl } from '../../shared/lib/auth-return-url/auth-return-url';
import { Auth } from './Auth';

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

function renderAuth(
  initialEntry: string | { pathname: string; search?: string; state?: unknown },
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Auth />
    </MemoryRouter>,
  );
}

describe('Auth', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('shows login, register, recovery, Google and cancel options', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();

    renderAuth('/auth');

    expect(screen.getByRole('heading', { name: 'Tu cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.getByLabelText('Correo electrónico')).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear mi cuenta' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    await user.click(screen.getByRole('button', { name: 'Recuperar contraseña' }));

    expect(
      screen.getByRole('heading', { name: 'Recuperar contraseña' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar instrucciones' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Volver a iniciar sesión' }));

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('preserves previous_url while switching modes', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: true }));

    renderAuth(`/auth?previous_url=${encodeURIComponent(previousUrl)}`);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    await user.click(screen.getByRole('button', { name: 'Recuperar contraseña' }));
    await user.click(screen.getByRole('button', { name: 'Volver a iniciar sesión' }));
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret12');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(previousUrl));
  });

  it('reads previous_url from navigation state', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9/publication/mesa?page=2#detalle';

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: true }));

    renderAuth({ pathname: '/auth', state: { previousUrl } });

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret12');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(previousUrl));
  });

  it('opens the recovery mode directly from the query parameter', () => {
    renderAuth('/auth?mode=forgot');

    expect(
      screen.getByRole('heading', { name: 'Recuperar contraseña' }),
    ).toBeInTheDocument();
  });

  it('cancels back to the full previous_url or the storefront fallback', async () => {
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9?page=2&name=mesa#ofertas';

    const first = renderAuth(`/auth?previous_url=${encodeURIComponent(previousUrl)}`);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(redirectToUrl).toHaveBeenCalledWith(previousUrl);

    first.unmount();
    renderAuth('/auth');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(redirectToUrl).toHaveBeenLastCalledWith('/');
  });
});
