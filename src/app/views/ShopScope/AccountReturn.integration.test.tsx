import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { redirectToUrl } from '../../shared/lib/auth-return-url/auth-return-url';
import { appRoutes } from '../../routes';

vi.mock('../../shared/lib/auth-return-url/auth-return-url', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../shared/lib/auth-return-url/auth-return-url')>();

  return { ...actual, redirectToUrl: vi.fn() };
});

const shop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  background: '#3f3a35',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#d9d3cd',
  logo: null,
};

const SHOP_URL = '/shop/bazar-del-sur-b7k2m9?name=mesa&page=2#ofertas';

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

function renderApp(initialEntry: string) {
  return render(
    <RouterProvider
      router={createMemoryRouter(appRoutes, { initialEntries: [initialEntry] })}
    />,
  );
}

function themeVariable(container: HTMLElement): string {
  const root = container.querySelector('.min-h-dvh');

  if (!(root instanceof HTMLElement)) {
    throw new Error('Missing layout root');
  }

  return root.style.getPropertyValue('--color-header-bg');
}

async function expectReturnTheme(): Promise<void> {
  const returned = renderApp(SHOP_URL);

  expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
  await waitFor(() => expect(themeVariable(returned.container)).toBe(shop.headerBackground));
  returned.unmount();
}

describe('account flow return to a themed shop', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/session') {
        return Promise.resolve(jsonResponse({ authenticated: false }));
      }

      if (url.pathname === '/accounts/shops/bazar-del-sur-b7k2m9') {
        return Promise.resolve(jsonResponse(shop));
      }

      if (url.pathname === '/catalog/publication') {
        const page = Number(url.searchParams.get('page') ?? '1');
        const size = Number(url.searchParams.get('size') ?? '24');

        return Promise.resolve(
          jsonResponse({ items: [], page, size, totalItems: 48, totalPages: 3 }),
        );
      }

      if (url.pathname === '/accounts/login') {
        return Promise.resolve(jsonResponse({ authenticated: true }));
      }

      if (
        url.pathname === '/accounts/verify-email' ||
        url.pathname === '/accounts/password/reset'
      ) {
        return Promise.resolve(jsonResponse({}));
      }

      return Promise.resolve(jsonResponse({}, 404));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('returns from manual login to the exact shop URL and applies its theme', async () => {
    const user = userEvent.setup();
    const app = renderApp(SHOP_URL);

    await screen.findByText('Bazar del Sur');
    await waitFor(() => expect(themeVariable(app.container)).toBe(shop.headerBackground));

    await user.click(await screen.findByRole('button', { name: 'Entrar' }));
    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    await user.click(within(dialog).getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { name: 'Tu cuenta' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret12');
    await user.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' }),
    );

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(SHOP_URL));
    app.unmount();
    await expectReturnTheme();
  });

  it('returns from email verification to the exact shop URL and applies its theme', async () => {
    const app = renderApp(
      `/auth/verify-email?token=verify-token&previous_url=${encodeURIComponent(SHOP_URL)}`,
    );

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(SHOP_URL));
    app.unmount();
    await expectReturnTheme();
  });

  it('returns from password reset to the exact shop URL and applies its theme', async () => {
    const user = userEvent.setup();
    const app = renderApp(
      `/auth/reset-password?token=reset-token&previous_url=${encodeURIComponent(SHOP_URL)}`,
    );

    await user.type(screen.getByLabelText('Nueva contraseña'), 'secret12');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'secret12');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    await waitFor(() => expect(redirectToUrl).toHaveBeenCalledWith(SHOP_URL));
    app.unmount();
    await expectReturnTheme();
  });
});
