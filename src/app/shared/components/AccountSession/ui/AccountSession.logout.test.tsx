import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountSession } from './AccountSession';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('AccountSession login error and logout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    window.history.replaceState(null, '', '/');
  });

  it('shows login-failed notice at the bottom of the sidebar when return URL has login_error and session is anonymous', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    window.history.replaceState(null, '', '/?login_error=1');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const user = userEvent.setup();
    render(<AccountSession />);

    const trigger = await screen.findByRole('button', { name: 'Entrar con Google' });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    expect(within(dialog).getByRole('alert')).toHaveTextContent('No se pudo entrar.');
    expect(within(dialog).getByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();
    expect(window.location.search).not.toContain('login_error');
  });

  it('returns to anonymous UI after a successful logout', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        jsonResponse({
          authenticated: true,
          id: 'acc-1',
          email: 'ana@example.com',
          name: 'Ana',
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const user = userEvent.setup();
    render(<AccountSession />);

    expect((await screen.findAllByText('Ana')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Salir' }));

    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();
    expect(screen.queryByText('Ana')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('http://api.friendly-e-shop.test/accounts/logout', {
        method: 'POST',
        credentials: 'include',
      });
    });
  });

  it('keeps the session and sidebar open when logout fails', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        jsonResponse({
          authenticated: true,
          id: 'acc-1',
          email: 'ana@example.com',
          name: 'Ana',
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }));

    const user = userEvent.setup();
    render(<AccountSession />);

    expect((await screen.findAllByText('Ana')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Salir' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Cuenta' })).getByRole('button', {
        name: 'Cerrar sesión',
      }),
    );

    expect(await screen.findByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
    expect(screen.getByRole('dialog', { name: 'Cuenta' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Entrar con Google' })).not.toBeInTheDocument();
  });
});
