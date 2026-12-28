import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from './routes';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function toUrl(input: Parameters<typeof fetch>[0]): URL {
  if (input instanceof URL) {
    return input;
  }

  return new URL(typeof input === 'string' ? input : input.url);
}

function renderRoute(initialEntry: string) {
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  return {
    memoryRouter,
    ...render(<RouterProvider router={memoryRouter} />),
  };
}

function expectAuthScreenWithoutStorefrontChrome() {
  expect(screen.queryByText('Friendly E-Shop')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('searchbox', { name: 'Buscar productos por nombre' }),
  ).not.toBeInTheDocument();
}

describe('public auth routes', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('renders the three public auth routes inside Layout and navigates between them', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/session') {
        return Promise.resolve(jsonResponse({ authenticated: false }));
      }

      if (url.pathname === '/accounts/verify-email') {
        return Promise.resolve(jsonResponse({ code: 'INVALID_TOKEN' }, 400));
      }

      return Promise.resolve(jsonResponse({}, 404));
    });

    const { memoryRouter } = renderRoute('/auth');

    expectAuthScreenWithoutStorefrontChrome();
    expect(screen.getByRole('heading', { name: 'Tu cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();

    await act(async () => {
      await memoryRouter.navigate('/auth/verify-email?token=token-123');
    });

    expectAuthScreenWithoutStorefrontChrome();
    expect(
      screen.getByRole('heading', { name: 'Verificación de correo' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El enlace no es válido.',
    );

    await act(async () => {
      await memoryRouter.navigate('/auth/reset-password?token=token-123');
    });

    expectAuthScreenWithoutStorefrontChrome();
    expect(
      screen.getByRole('heading', { name: 'Restablecer contraseña' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nueva contraseña')).toBeInTheDocument();
  });
});
