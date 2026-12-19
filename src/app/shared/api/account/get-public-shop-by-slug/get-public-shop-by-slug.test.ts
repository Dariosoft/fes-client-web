import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPublicShopBySlug } from './get-public-shop-by-slug';

const validResponse = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: 'Artículos para el hogar.',
  headerBackground: '#f8f6f3',
  headerBorder: '#3f3a35',
  primary: '#5b544e',
  accent: '#bd7228',
  componentBorder: '#d9d3cd',
  logo: null,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function firstFetchCall() {
  return vi.mocked(globalThis.fetch).mock.calls[0];
}

describe('getPublicShopBySlug', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('requests the encoded shop slug with public credentials', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(validResponse));

    await expect(getPublicShopBySlug({ shopSlug: 'bazar del/sur-b7k2m9' })).resolves.toEqual(
      validResponse,
    );

    expect(firstFetchCall()?.[0]).toBe(
      'http://api.friendly-e-shop.test/accounts/shops/bazar%20del%2Fsur-b7k2m9',
    );
    expect(firstFetchCall()?.[1]?.credentials).toBe('omit');
    expect(firstFetchCall()?.[1]?.headers).toEqual({ Accept: 'application/json' });
  });

  it('forwards the abort signal to fetch', async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(validResponse));

    await getPublicShopBySlug({ shopSlug: 'bazar-del-sur-b7k2m9', signal: controller.signal });

    expect(firstFetchCall()?.[1]?.signal).toBe(controller.signal);
  });

  it.each([404, 400])('returns null when the api responds %i', async (status) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}, status));

    await expect(getPublicShopBySlug({ shopSlug: 'old-slug-b7k2m9' })).resolves.toBeNull();
  });

  it('rejects a failed request with the HTTP status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}, 500));

    await expect(getPublicShopBySlug({ shopSlug: 'bazar-del-sur-b7k2m9' })).rejects.toThrow(
      'Shop request failed with status 500',
    );
  });

  it('rejects an invalid JSON body', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('no es json', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );

    await expect(getPublicShopBySlug({ shopSlug: 'bazar-del-sur-b7k2m9' })).rejects.toThrow();
  });

  it.each([
    ['a missing seller account', { ...validResponse, sellerAccountId: undefined }],
    ['an empty seller account', { ...validResponse, sellerAccountId: '' }],
    ['a non-string seller account', { ...validResponse, sellerAccountId: 42 }],
    ['a missing slug', { ...validResponse, slug: undefined }],
    ['an empty slug', { ...validResponse, slug: '' }],
    ['a non-string slug', { ...validResponse, slug: 42 }],
    ['a missing public id', { ...validResponse, publicId: undefined }],
    ['an empty public id', { ...validResponse, publicId: '' }],
    ['a non-string public id', { ...validResponse, publicId: 42 }],
    ['a missing name', { ...validResponse, name: undefined }],
    ['an invalid primary color', { ...validResponse, primary: 'not-a-color' }],
    ['a non-string logo', { ...validResponse, logo: 42 }],
  ])('rejects a response with %s', (_label, body) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(body));

    return expect(getPublicShopBySlug({ shopSlug: 'bazar-del-sur-b7k2m9' })).rejects.toThrow(
      'Shop response shape is invalid',
    );
  });

  it('propagates the abort error from fetch', async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new DOMException('The operation was aborted.', 'AbortError'),
    );

    await expect(
      getPublicShopBySlug({ shopSlug: 'bazar-del-sur-b7k2m9', signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});
