import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { AccountSession } from './AccountSession';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function AccountLocationProbe() {
  const location = useLocation();
  const previousFromQuery = new URLSearchParams(location.search).get('previous_url') ?? '';
  const state = location.state as
    | {
        previousUrl?: unknown;
        shopChrome?: { shop?: { name?: unknown } | null } | null;
      }
    | null;
  const previousFromState =
    state !== null && typeof state?.previousUrl === 'string' ? state.previousUrl : '';
  const shopName =
    typeof state?.shopChrome?.shop?.name === 'string' ? state.shopChrome.shop.name : '';

  return (
    <>
      <p data-testid="account-location">{location.pathname}</p>
      <p data-testid="account-previous-query">{previousFromQuery}</p>
      <p data-testid="account-previous-state">{previousFromState}</p>
      <p data-testid="account-shop-state">{shopName}</p>
    </>
  );
}

const shop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  background: '#e9dbcd',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#f5f5f5',
  logo: null,
};

describe('AccountSession', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('shows Entrar and not Salir for an anonymous session', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    renderWithCart(<AccountSession />);

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument();
  });

  it('hides Compras realizadas for guests', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));
    const user = userEvent.setup();

    renderWithCart(<AccountSession />);

    await user.click(await screen.findByRole('button', { name: 'Entrar' }));
    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    expect(within(dialog).queryByRole('link', { name: 'Compras realizadas' })).not.toBeInTheDocument();
    expect(within(dialog).queryByText('Compras')).not.toBeInTheDocument();
  });

  it('opens the sidebar with navigation links and the login option at the bottom', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.stubEnv('VITE_PANEL_BASE_URL', 'https://panel.friendly-e-shop.test/');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const user = userEvent.setup();
    renderWithCart(<AccountSession />);

    const trigger = await screen.findByRole('button', { name: 'Entrar' });

    expect(trigger).toHaveClass('text-highlight', 'bg-transparent', 'sm:col-start-1');
    expect(trigger).not.toHaveClass('bg-highlight', 'border-2');
    expect(trigger).toHaveTextContent('');
    expect(trigger.parentElement).toHaveClass(
      'col-start-1',
      'row-start-1',
      'sm:contents',
    );
    expect(trigger.querySelector('svg')).toHaveClass('size-7');
    expect(trigger.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });
    const exploreLink = within(dialog).getByRole('link', { name: 'Explorar tiendas' });
    const panelLink = within(dialog).getByRole('link', { name: 'Abrir mi tienda' });
    const separator = within(dialog).getByRole('separator');
    const loginHeading = within(dialog).getByRole('heading', { name: 'Iniciar sesión' });

    expect(within(dialog).getByText('Tiendas')).toBeInTheDocument();
    expect(exploreLink).toHaveAttribute('href', '/');
    expect(panelLink).toHaveAttribute('href', 'https://panel.friendly-e-shop.test');
    expect(panelLink).toHaveAttribute('target', '_blank');
    expect(panelLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(separator.compareDocumentPosition(exploreLink) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(separator.compareDocumentPosition(loginHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(loginHeading).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Entrar' })).toHaveClass(
      'bg-primary',
      'text-on-primary',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar menú' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('shows the menu trigger when authenticated and keeps the name inside the sidebar', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.stubEnv('VITE_PANEL_BASE_URL', 'https://panel.friendly-e-shop.test/');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        authenticated: true,
        id: 'acc-1',
        email: 'ana@example.com',
        name: 'Ana',
      }),
    );

    renderWithCart(<AccountSession />);

    expect((await screen.findAllByText('Ana')).length).toBeGreaterThan(0);
    const logoutTrigger = screen.getByRole('button', { name: 'Salir' });

    expect(logoutTrigger).toBeInTheDocument();
    expect(logoutTrigger).toHaveClass('text-highlight', 'bg-transparent', 'sm:col-start-1');
    expect(logoutTrigger).not.toHaveClass('bg-highlight', 'border-2');
    expect(logoutTrigger).toHaveTextContent('');
    expect(logoutTrigger.querySelector('svg')).toHaveClass('size-7');
    expect(logoutTrigger.parentElement).toHaveClass(
      'col-start-1',
      'row-start-1',
      'sm:contents',
    );
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();

    await userEvent.setup().click(logoutTrigger);

    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    expect(within(dialog).getByRole('heading', { name: 'Ana' })).toBeInTheDocument();
    expect(within(dialog).getByText('ana@example.com')).toHaveClass('text-popup-muted-foreground');
    expect(within(dialog).queryByText('Tu cuenta')).not.toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Explorar tiendas' })).toHaveAttribute('href', '/');
    const panelLink = within(dialog).getByRole('link', { name: 'Abrir mi tienda' });
    expect(panelLink).toHaveAttribute('href', 'https://panel.friendly-e-shop.test');
    expect(panelLink).toHaveAttribute('target', '_blank');
    expect(panelLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(dialog).getByRole('separator')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();

    const purchasesLink = within(dialog).getByRole('link', { name: 'Compras realizadas' });

    expect(purchasesLink).toHaveAttribute('href', '/compras');
    expect(within(dialog).getByText('Compras')).toBeInTheDocument();
  });

  it('navigates to /compras and closes the sidebar from Compras realizadas', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        authenticated: true,
        id: 'acc-1',
        email: 'ana@example.com',
        name: 'Ana',
      }),
    );
    const user = userEvent.setup();

    renderWithCart(
      <>
        <AccountSession />
        <AccountLocationProbe />
      </>,
      { initialEntries: ['/shop/bazar-del-sur-b7k2m9'], withCartProvider: false },
    );

    await user.click(await screen.findByRole('button', { name: 'Salir' }));
    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    await user.click(within(dialog).getByRole('link', { name: 'Compras realizadas' }));

    await waitFor(() =>
      expect(screen.getByTestId('account-location')).toHaveTextContent('/compras'),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the page usable and shows the notice at the bottom of the sidebar when session is unreachable', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));

    const user = userEvent.setup();
    renderWithCart(<AccountSession />);

    const trigger = await screen.findByRole('button', { name: 'Entrar' });

    expect(trigger).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'No se pudo comprobar la sesión.',
    );
    expect(within(dialog).getByRole('button', { name: 'Entrar' })).toHaveClass(
      'bg-primary',
      'text-on-primary',
    );
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument();
  });

  it('navigates to /auth preserving the full previous_url from the account menu', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));
    const user = userEvent.setup();
    const currentUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    renderWithCart(
      <>
        <AccountSession />
        <AccountLocationProbe />
      </>,
      { initialEntries: [currentUrl] },
    );

    await user.click(await screen.findByRole('button', { name: 'Entrar' }));
    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    await user.click(within(dialog).getByRole('button', { name: 'Entrar' }));

    await waitFor(() =>
      expect(screen.getByTestId('account-location')).toHaveTextContent('/auth'),
    );
    expect(screen.getByTestId('account-previous-query')).toHaveTextContent(currentUrl);
    expect(screen.getByTestId('account-previous-state')).toHaveTextContent(currentUrl);
  });

  it('forwards the active shop theme to the auth page', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));
    const user = userEvent.setup();
    const currentUrl = '/shop/bazar-del-sur-b7k2m9?page=2';

    renderWithCart(
      <>
        <AccountSession shopChrome={{ shop, themeEnabled: true }} />
        <AccountLocationProbe />
      </>,
      { initialEntries: [currentUrl] },
    );

    await user.click(await screen.findByRole('button', { name: 'Entrar' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Cuenta' })).getByRole('button', {
        name: 'Entrar',
      }),
    );

    await waitFor(() =>
      expect(screen.getByTestId('account-location')).toHaveTextContent('/auth'),
    );
    expect(screen.getByTestId('account-shop-state')).toHaveTextContent('Bazar del Sur');
  });

  it('requests session with credentials against the shared API base', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    renderWithCart(<AccountSession />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('http://api.friendly-e-shop.test/accounts/session', {
        credentials: 'include',
      });
    });
  });
});
