import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPublications } from './get-publications';

const validResponse = {
  items: [
    {
      id: 'product-1',
      slug: 'zapatillas-urbanas',
      publicId: 'p4x8q1',
      name: 'Zapatillas urbanas',
      price: 45999.5,
      currency: 'ARS',
      stock: 3,
      category: { id: 'cat-1', name: 'Calzado' },
      images: [{ id: 'image-1', url: 'https://cdn.friendly-e-shop.test/zapatillas.webp' }],
    },
  ],
  page: 1,
  size: 24,
  totalItems: 57,
  totalPages: 3,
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

describe('getPublications', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('requests the published products with page, size and no credentials', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(validResponse));

    await expect(getPublications({ name: '', page: 2, size: 24 })).resolves.toEqual(validResponse);

    expect(firstFetchCall()?.[0]).toBe(
      'http://api.friendly-e-shop.test/catalog/publication?page=2&size=24',
    );
    expect(firstFetchCall()?.[1]?.credentials).toBe('omit');
    expect(firstFetchCall()?.[1]?.headers).toEqual({ Accept: 'application/json' });
  });

  it('adds the name parameter only when there is a search term', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(validResponse));

    await getPublications({ name: 'zapatillas urbanas', page: 1, size: 24 });

    expect(firstFetchCall()?.[0]).toBe(
      'http://api.friendly-e-shop.test/catalog/publication?name=zapatillas+urbanas&page=1&size=24',
    );
  });

  it('adds the seller account id when the search is scoped to a shop', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(validResponse));

    await getPublications({ sellerAccountId: 'seller/1', name: '', page: 1, size: 24 });

    expect(firstFetchCall()?.[0]).toBe(
      'http://api.friendly-e-shop.test/catalog/publication?sellerAccountId=seller%2F1&page=1&size=24',
    );
  });

  it('omits an empty seller account id', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(validResponse));

    await getPublications({ sellerAccountId: '', name: '', page: 1, size: 24 });

    expect(firstFetchCall()?.[0]).toBe(
      'http://api.friendly-e-shop.test/catalog/publication?page=1&size=24',
    );
  });

  it('forwards the abort signal to fetch', async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(validResponse));

    await getPublications({ name: '', page: 1, size: 24, signal: controller.signal });

    expect(firstFetchCall()?.[1]?.signal).toBe(controller.signal);
  });

  it('rejects a failed request with the HTTP status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}, 503));

    await expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow(
      'Catalog request failed with status 503',
    );
  });

  it('rejects an invalid JSON body', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('no es json', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );

    await expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow();
  });

  it('rejects a response missing required fields', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ items: [], page: 1, size: 24, totalItems: 0 }),
    );

    await expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow(
      'Catalog response shape is invalid',
    );
  });

  it('rejects a product with an invalid price or images', async () => {
    const invalidPrice = {
      ...validResponse,
      items: [{ ...validResponse.items[0], price: '45999.50' }],
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse(invalidPrice));

    await expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow(
      'Catalog response shape is invalid',
    );

    const invalidImages = {
      ...validResponse,
      items: [{ ...validResponse.items[0], images: [{ id: 'image-1' }] }],
    };
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(jsonResponse(invalidImages));

    await expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow(
      'Catalog response shape is invalid',
    );

    const invalidStock = {
      ...validResponse,
      items: [{ ...validResponse.items[0], stock: '3' }],
    };
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(jsonResponse(invalidStock));

    await expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow(
      'Catalog response shape is invalid',
    );
  });

  it('accepts a product whose stock is not informed', async () => {
    const withoutStock = {
      ...validResponse,
      items: [{ ...validResponse.items[0], stock: null }],
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(withoutStock));

    await expect(getPublications({ name: '', page: 1, size: 24 })).resolves.toEqual(withoutStock);
  });

  it('accepts the hasCategories flag from the page contract', async () => {
    const withFlag = { ...validResponse, hasCategories: true };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(withFlag));

    await expect(getPublications({ name: '', page: 1, size: 24 })).resolves.toEqual(withFlag);
  });

  it('rejects an invalid hasCategories flag', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ ...validResponse, hasCategories: 'yes' }),
    );

    await expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow(
      'Catalog response shape is invalid',
    );
  });

  it('accepts a product without a category', async () => {
    const withoutCategory = {
      ...validResponse,
      items: [{ ...validResponse.items[0], category: null }],
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(withoutCategory));

    await expect(getPublications({ name: '', page: 1, size: 24 })).resolves.toEqual(
      withoutCategory,
    );
  });

  it.each([
    ['a missing slug', { slug: undefined }],
    ['an empty slug', { slug: '' }],
    ['a non-string slug', { slug: 42 }],
    ['a missing public id', { publicId: undefined }],
    ['an empty public id', { publicId: '' }],
    ['a non-string public id', { publicId: 42 }],
    ['a missing category', { category: undefined }],
    ['a non-object category', { category: 'cat-1' }],
    ['a category without id', { category: { name: 'Calzado' } }],
    ['a category with an empty id', { category: { id: '', name: 'Calzado' } }],
    ['a category without name', { category: { id: 'cat-1' } }],
    ['a category with an empty name', { category: { id: 'cat-1', name: '' } }],
    [
      'a category with an invalid background color',
      { category: { id: 'cat-1', name: 'Calzado', backgroundColor: 'white' } },
    ],
    [
      'a category with an invalid border color',
      { category: { id: 'cat-1', name: 'Calzado', borderColor: '#123' } },
    ],
  ])('rejects a product with %s', (_label, overrides) => {
    const invalidProduct = { ...validResponse.items[0], ...overrides };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ ...validResponse, items: [invalidProduct] }),
    );

    return expect(getPublications({ name: '', page: 1, size: 24 })).rejects.toThrow(
      'Catalog response shape is invalid',
    );
  });

  it('propagates the abort error from fetch', async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new DOMException('The operation was aborted.', 'AbortError'),
    );

    await expect(
      getPublications({ name: '', page: 1, size: 24, signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('accepts an empty catalog as a valid response', async () => {
    const emptyCatalog = { items: [], page: 1, size: 24, totalItems: 0, totalPages: 0 };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(emptyCatalog));

    await expect(getPublications({ name: '', page: 1, size: 24 })).resolves.toEqual(emptyCatalog);
  });
});
