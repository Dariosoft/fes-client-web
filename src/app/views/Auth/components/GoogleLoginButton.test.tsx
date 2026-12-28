import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { redirectToUrl } from '../../../shared/lib/auth-return-url/auth-return-url';
import { GoogleLoginButton } from './GoogleLoginButton';

vi.mock('../../../shared/lib/auth-return-url/auth-return-url', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../../shared/lib/auth-return-url/auth-return-url')
    >();

  return { ...actual, redirectToUrl: vi.fn() };
});

describe('GoogleLoginButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('navigates to the Google login URL with the full previous_url encoded', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const user = userEvent.setup();
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';

    render(<GoogleLoginButton previousUrl={previousUrl} />);

    await user.click(screen.getByRole('button', { name: 'Entrar con Google' }));

    expect(redirectToUrl).toHaveBeenCalledWith(
      `http://api.friendly-e-shop.test/accounts/login/google?return_to=${encodeURIComponent(
        `${window.location.origin}${previousUrl}`,
      )}`,
    );
  });
});
