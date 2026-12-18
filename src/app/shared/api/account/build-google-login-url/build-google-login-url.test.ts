import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildGoogleLoginUrl } from './build-google-login-url';

describe('buildGoogleLoginUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('builds the Google login URL with the current page encoded as return_to', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const currentPage =
      'http://market.friendly-e-shop.test/shop/seller-1?name=mate&page=2&size=48';

    const url = buildGoogleLoginUrl(currentPage);

    expect(url).toBe(
      'http://api.friendly-e-shop.test/accounts/login/google?return_to=http%3A%2F%2Fmarket.friendly-e-shop.test%2Fshop%2Fseller-1%3Fname%3Dmate%26page%3D2%26size%3D48',
    );
  });
});
