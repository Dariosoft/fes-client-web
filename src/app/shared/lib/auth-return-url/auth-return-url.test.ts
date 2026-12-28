import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildAuthPath,
  buildForgotPasswordPath,
  capturePreviousUrl,
  DEFAULT_AUTH_RETURN_URL,
  readPreviousUrl,
  resolveAuthReturnUrl,
} from './auth-return-url';

describe('auth-return-url', () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('captures the full path with query and hash', () => {
    expect(
      capturePreviousUrl({
        pathname: '/shop/bazar-b7k2m9',
        search: '?page=2&name=mesa',
        hash: '#ofertas',
      }),
    ).toBe('/shop/bazar-b7k2m9?page=2&name=mesa#ofertas');
  });

  it('falls back to the storefront path when the location is empty', () => {
    expect(capturePreviousUrl({ pathname: '', search: '', hash: '' })).toBe('/');
  });

  it('builds the auth path preserving the encoded previous_url', () => {
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';
    const path = buildAuthPath(previousUrl);
    const params = new URLSearchParams(path.split('?')[1]);

    expect(path.startsWith('/auth?')).toBe(true);
    expect(params.get('previous_url')).toBe(previousUrl);
    expect(buildAuthPath(null)).toBe('/auth');
    expect(buildAuthPath('')).toBe('/auth');
  });

  it('builds the forgot-password auth path preserving previous_url', () => {
    const previousUrl = '/shop/bazar-b7k2m9?page=2#ofertas';
    const path = buildForgotPasswordPath(previousUrl);
    const params = new URLSearchParams(path.split('?')[1]);

    expect(params.get('mode')).toBe('forgot');
    expect(params.get('previous_url')).toBe(previousUrl);
    expect(buildForgotPasswordPath(null)).toBe('/auth?mode=forgot');
  });

  it('reads previous_url from navigation state or query, preferring state', () => {
    expect(readPreviousUrl({ previousUrl: '/shop/a?page=2#top' }, '')).toBe(
      '/shop/a?page=2#top',
    );
    expect(
      readPreviousUrl(null, '?previous_url=%2Fshop%2Fa%3Fpage%3D2%23top'),
    ).toBe('/shop/a?page=2#top');
    expect(readPreviousUrl({ other: true }, '')).toBeNull();
    expect(readPreviousUrl(null, '?previous_url=')).toBeNull();
    expect(readPreviousUrl(undefined, '')).toBeNull();
  });

  it('resolves return_to first, then previous_url, then the storefront fallback', () => {
    expect(
      resolveAuthReturnUrl({
        returnTo: '/shop/return?page=3#top',
        previousUrl: '/shop/previous?page=2',
      }),
    ).toBe('/shop/return?page=3#top');
    expect(
      resolveAuthReturnUrl({
        returnTo: null,
        previousUrl: '/shop/previous?page=2#detail',
      }),
    ).toBe('/shop/previous?page=2#detail');
    expect(resolveAuthReturnUrl({ returnTo: '  ', previousUrl: null })).toBe(
      DEFAULT_AUTH_RETURN_URL,
    );
    expect(resolveAuthReturnUrl({})).toBe('/');
  });

  it('decodes an encoded return target and keeps malformed values intact', () => {
    expect(
      resolveAuthReturnUrl({
        returnTo: '%2Fshop%2Fbazar-b7k2m9%3Fpage%3D2%23ofertas',
      }),
    ).toBe('/shop/bazar-b7k2m9?page=2#ofertas');
    expect(resolveAuthReturnUrl({ returnTo: '%E0%A4%A' })).toBe('%E0%A4%A');
    expect(resolveAuthReturnUrl({ returnTo: '   ' })).toBe('/');
  });

  it('does not persist tokens or passwords in browser storage', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const previousUrl = '/shop/bazar-b7k2m9?token=secret#reset';

    capturePreviousUrl({ pathname: '/shop/bazar-b7k2m9', search: '?token=secret', hash: '#reset' });
    buildAuthPath(previousUrl);
    resolveAuthReturnUrl({ returnTo: previousUrl, previousUrl });

    expect(setItem).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
