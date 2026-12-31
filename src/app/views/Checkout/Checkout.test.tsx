import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from '../../shared/lib/cart/cart-constants';
import type { CartItem, ShopCart } from '../../shared/lib/cart/cart-types';
import { renderWithCart } from '../../../test/render-with-cart';
import { useCart } from '../../shared/components/Cart/hooks/use-cart/use-cart';
import { Checkout } from './Checkout';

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

function parsedBody(body: BodyInit | null | undefined): Record<string, unknown> {
  return typeof body === 'string'
    ? (JSON.parse(body) as Record<string, unknown>)
    : {};
}

const item: CartItem = {
  productId: 'product-1',
  name: 'Zapatillas urbanas',
  unitPrice: 1000,
  currency: 'ARS',
  quantity: 2,
  stock: 5,
};

const usdItem: CartItem = {
  productId: 'product-2',
  name: 'Billetera',
  unitPrice: 20,
  currency: 'USD',
  quantity: 1,
  stock: 5,
};

function buildCart(overrides: Partial<ShopCart> = {}): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [item],
    updatedAt: Date.now(),
    ...overrides,
  };
}

function storageFor(carts: ShopCart[]): Record<string, string> {
  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts }),
  };
}

const savedAddress = {
  id: 'address-1',
  label: 'Casa',
  street: 'Av. Siempre Viva',
  number: '742',
  locality: 'Springfield',
  postalCode: '1234',
  province: 'Buenos Aires',
};

const createdAddress = {
  id: 'address-2',
  label: null,
  street: 'Calle 1',
  number: '10',
  locality: 'Centro',
  postalCode: '5000',
  province: 'Córdoba',
};

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="checkout-location">{`${location.pathname}${location.search}`}</p>;
}

function CartProbe() {
  const { carts } = useCart();

  return (
    <p data-testid="checkout-carts">
      {carts.map((cart) => cart.sellerAccountId).join(',')}
    </p>
  );
}

function renderCheckoutWithCart(carts: ShopCart[] = [buildCart()]) {
  return renderWithCart(
    <>
      <Routes>
        <Route path="/checkout/:sellerAccountId" element={<Checkout />} />
        <Route path="*" element={<p>Otra ruta</p>} />
      </Routes>
      <LocationProbe />
      <CartProbe />
    </>,
    {
      initialEntries: ['/checkout/seller-1'],
      initialStorage: carts.length === 0 ? undefined : storageFor(carts),
    },
  );
}

type Handlers = {
  addresses?: () => Promise<Response>;
  postAddress?: (body: Record<string, unknown>) => Promise<Response>;
  postPurchase?: (body: Record<string, unknown>) => Promise<Response>;
};

function installFetch(handlers: Handlers = {}) {
  const calls: { method: string; pathname: string; body: Record<string, unknown> }[] = [];

  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = toUrl(input);
    const method = init?.method ?? 'GET';
    const body = parsedBody(init?.body);

    calls.push({ method, pathname: url.pathname, body });

    if (url.pathname === '/accounts/addresses' && method === 'GET') {
      return handlers.addresses
        ? handlers.addresses()
        : Promise.resolve(jsonResponse([savedAddress]));
    }

    if (url.pathname === '/accounts/addresses' && method === 'POST') {
      return handlers.postAddress
        ? handlers.postAddress(body)
        : Promise.resolve(jsonResponse(createdAddress, 201));
    }

    if (url.pathname === '/orders/purchases' && method === 'POST') {
      return handlers.postPurchase
        ? handlers.postPurchase(body)
        : Promise.resolve(jsonResponse({ id: 'order-1' }, 201));
    }

    return Promise.resolve(jsonResponse({}, 404));
  });

  return calls;
}

describe('Checkout', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=checkout-token; path=/';
    localStorage.clear();
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it('shows an empty state without fetching addresses or allowing order creation', () => {
    const calls = installFetch();

    renderCheckoutWithCart([]);

    expect(screen.getByRole('heading', { name: 'No hay productos en esta tienda' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enviar a WhatsApp' })).not.toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('creates a purchase from a saved address and removes only that shop cart', async () => {
    const calls = installFetch();
    const user = userEvent.setup();

    renderCheckoutWithCart([
      buildCart(),
      buildCart({ sellerAccountId: 'seller-2', shopName: 'Tienda Dos' }),
    ]);

    const addressRadio = await screen.findByRole('radio', { name: /Casa: Av\. Siempre Viva 742/ });

    await user.click(addressRadio);
    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    await waitFor(() =>
      expect(screen.getByTestId('checkout-location')).toHaveTextContent('/pedidos/order-1'),
    );
    const purchaseCall = calls.find(
      (call) => call.pathname === '/orders/purchases' && call.method === 'POST',
    );

    expect(purchaseCall?.body).toEqual({
      tenantId: 'seller-1',
      items: [{ productId: 'product-1', quantity: 2 }],
      deliveryAddress: {
        label: 'Casa',
        street: 'Av. Siempre Viva',
        number: '742',
        locality: 'Springfield',
        postalCode: '1234',
        province: 'Buenos Aires',
      },
    });
    expect(screen.getByTestId('checkout-carts')).toHaveTextContent('seller-2');
  });

  it('creates a new address inline, sends notes only to the order and keeps mixed-currency items in one order', async () => {
    const calls = installFetch({ addresses: () => Promise.resolve(jsonResponse([])) });
    const user = userEvent.setup();

    renderCheckoutWithCart([buildCart({ items: [item, usdItem] })]);

    await screen.findByText(/Todavía no tenés direcciones guardadas/);
    await user.click(screen.getByRole('radio', { name: 'Cargar dirección nueva' }));
    await user.type(screen.getByLabelText('Calle'), 'Calle 1');
    await user.type(screen.getByLabelText('Número'), '10');
    await user.type(screen.getByLabelText('Localidad'), 'Centro');
    await user.type(screen.getByLabelText('Código postal'), '5000');
    await user.type(screen.getByLabelText('Provincia'), 'Córdoba');
    await user.type(screen.getByLabelText('Observaciones (opcional)'), 'Entregar tarde');
    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    await waitFor(() =>
      expect(screen.getByTestId('checkout-location')).toHaveTextContent('/pedidos/order-1'),
    );
    const addressCall = calls.find(
      (call) => call.pathname === '/accounts/addresses' && call.method === 'POST',
    );
    const purchaseCall = calls.find(
      (call) => call.pathname === '/orders/purchases' && call.method === 'POST',
    );

    expect(addressCall?.body).toEqual({
      street: 'Calle 1',
      number: '10',
      locality: 'Centro',
      postalCode: '5000',
      province: 'Córdoba',
    });
    expect(addressCall?.body).not.toHaveProperty('deliveryNotes');
    expect(purchaseCall?.body).toMatchObject({
      tenantId: 'seller-1',
      items: [
        { productId: 'product-1', quantity: 2 },
        { productId: 'product-2', quantity: 1 },
      ],
      deliveryAddress: {
        street: 'Calle 1',
        number: '10',
        locality: 'Centro',
        postalCode: '5000',
        province: 'Córdoba',
      },
      deliveryNotes: 'Entregar tarde',
    });
    expect(purchaseCall?.body.deliveryAddress).not.toHaveProperty('id');
    expect(calls.filter((call) => call.pathname === '/orders/purchases')).toHaveLength(1);
  });

  it('blocks submitting without a selected address and reports missing fields', async () => {
    const calls = installFetch();
    const user = userEvent.setup();

    renderCheckoutWithCart();

    await screen.findByRole('radio', { name: /Casa: Av\. Siempre Viva 742/ });
    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Seleccioná una dirección de entrega.');
    expect(calls.some((call) => call.pathname === '/orders/purchases')).toBe(false);
  });

  it('reports incomplete new address fields in Spanish and blocks sending', async () => {
    const calls = installFetch({ addresses: () => Promise.resolve(jsonResponse([])) });
    const user = userEvent.setup();

    renderCheckoutWithCart();

    await screen.findByText(/Todavía no tenés direcciones guardadas/);
    await user.click(screen.getByRole('radio', { name: 'Cargar dirección nueva' }));
    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    expect(
      screen.getByText('Completá los campos obligatorios de la dirección.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresá la calle.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá el número.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá la localidad.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá el código postal.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá la provincia.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
  });

  it('shows an address creation error and preserves the form', async () => {
    const calls = installFetch({
      addresses: () => Promise.resolve(jsonResponse([])),
      postAddress: () => Promise.resolve(jsonResponse({ code: 'VALIDATION_ERROR' }, 500)),
    });
    const user = userEvent.setup();

    renderCheckoutWithCart();

    await screen.findByText(/Todavía no tenés direcciones guardadas/);
    await user.click(screen.getByRole('radio', { name: 'Cargar dirección nueva' }));
    await user.type(screen.getByLabelText('Calle'), 'Calle 1');
    await user.type(screen.getByLabelText('Número'), '10');
    await user.type(screen.getByLabelText('Localidad'), 'Centro');
    await user.type(screen.getByLabelText('Código postal'), '5000');
    await user.type(screen.getByLabelText('Provincia'), 'Córdoba');
    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    expect(
      await screen.findByText('No se pudo guardar la dirección. Intentá nuevamente.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Calle')).toHaveValue('Calle 1');
    expect(calls.some((call) => call.pathname === '/orders/purchases')).toBe(false);
  });

  it('keeps created address and data on order failure and retries without recreating the address', async () => {
    let purchaseAttempts = 0;
    const calls = installFetch({
      addresses: () => Promise.resolve(jsonResponse([])),
      postPurchase: () => {
        purchaseAttempts += 1;

        return purchaseAttempts === 1
          ? Promise.resolve(jsonResponse({ code: 'SERVER_ERROR' }, 500))
          : Promise.resolve(jsonResponse({ id: 'order-9' }, 201));
      },
    });
    const user = userEvent.setup();

    renderCheckoutWithCart();

    await screen.findByText(/Todavía no tenés direcciones guardadas/);
    await user.click(screen.getByRole('radio', { name: 'Cargar dirección nueva' }));
    await user.type(screen.getByLabelText('Calle'), 'Calle 1');
    await user.type(screen.getByLabelText('Número'), '10');
    await user.type(screen.getByLabelText('Localidad'), 'Centro');
    await user.type(screen.getByLabelText('Código postal'), '5000');
    await user.type(screen.getByLabelText('Provincia'), 'Córdoba');
    await user.type(screen.getByLabelText('Observaciones (opcional)'), 'Tocar timbre');
    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    expect(
      await screen.findByText('No se pudo crear el pedido. Intentá nuevamente.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Calle')).toHaveValue('Calle 1');
    expect(screen.getByLabelText('Observaciones (opcional)')).toHaveValue('Tocar timbre');

    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    await waitFor(() =>
      expect(screen.getByTestId('checkout-location')).toHaveTextContent('/pedidos/order-9'),
    );
    expect(
      calls.filter((call) => call.pathname === '/accounts/addresses' && call.method === 'POST'),
    ).toHaveLength(1);
    expect(
      calls.filter((call) => call.pathname === '/orders/purchases' && call.method === 'POST'),
    ).toHaveLength(2);
  });

  it('prevents duplicate submissions while the order is in progress', async () => {
    let resolvePurchase: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolvePurchase = resolve;
    });
    const calls = installFetch({ postPurchase: () => pending });
    const user = userEvent.setup();

    renderCheckoutWithCart();

    await user.click(
      await screen.findByRole('radio', { name: /Casa: Av\. Siempre Viva 742/ }),
    );
    const button = screen.getByRole('button', { name: 'Enviar a WhatsApp' });

    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Enviando…' })).toBeDisabled(),
    );
    expect(screen.getByRole('button', { name: 'Enviando…' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(
      calls.filter((call) => call.pathname === '/orders/purchases'),
    ).toHaveLength(1);

    resolvePurchase(jsonResponse({ id: 'order-1' }, 201));

    await waitFor(() =>
      expect(screen.getByTestId('checkout-location')).toHaveTextContent('/pedidos/order-1'),
    );
  });

  it('shows an address loading error with retry', async () => {
    let attempts = 0;
    const calls = installFetch({
      addresses: () => {
        attempts += 1;

        return Promise.resolve(
          attempts === 1 ? jsonResponse({ code: 'SERVER_ERROR' }, 500) : jsonResponse([savedAddress]),
        );
      },
    });
    const user = userEvent.setup();

    renderCheckoutWithCart();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar las direcciones',
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('radio', { name: /Casa: Av\. Siempre Viva 742/ })).toBeInTheDocument();
    expect(calls.filter((call) => call.pathname === '/accounts/addresses')).toHaveLength(2);
  });
});
