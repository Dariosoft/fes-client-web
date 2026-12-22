import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPanelBaseUrl } from './panel-base-url';

describe('getPanelBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('falls back to the development panel origin', () => {
    expect(getPanelBaseUrl()).toBe('https://panel.friendly-e-shop.duckdns.org');
  });

  it('uses the configured environment origin without trailing slashes', () => {
    vi.stubEnv('VITE_PANEL_BASE_URL', 'https://panel.friendly-e-shop.cloud///');

    expect(getPanelBaseUrl()).toBe('https://panel.friendly-e-shop.cloud');
  });

  it('falls back when the environment value is blank', () => {
    vi.stubEnv('VITE_PANEL_BASE_URL', '   ');

    expect(getPanelBaseUrl()).toBe('https://panel.friendly-e-shop.duckdns.org');
  });
});
