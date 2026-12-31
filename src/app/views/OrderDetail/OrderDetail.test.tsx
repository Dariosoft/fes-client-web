import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithCart } from '../../../test/render-with-cart';
import type { OrderDetail as OrderDetailModel, OrderItem } from '../../shared/api/orders/types';
import { OrderDetail } from './OrderDetail';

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

const arsItem: OrderItem = {
  productId: 'product-1',
  name: 'Zapatillas urbanas',
  unitPrice: 1000,
  currency: 'ARS',
  quantity: 2,
  stock: 5,
};

const usdItem: OrderItem = {
  productId: 'product-2',
  name: 'Billetera',
  unitPrice: 20,
  currency: 'USD',
  quantity: 1,
  stock: 5,
};

const scargItem: OrderItem = {
  productId: 'product-3',
  name: 'Bufanda',
  unitPrice: 500,
  currency: 'ARS',
  quantity: 1,
  stock: 3,
};

function buildDetail(overrides: Partial<OrderDetailModel> = {}): OrderDetailModel {
  return {
    id: 'order-1',
    createdAt: '2026-12-31T14:00:00Z',
    shopName: 'Bazar del Sur',
    sellerAccountId: 'seller-1',
    items: [arsItem],
    totalsByCurrency: [{ currency: 'ARS', total: 2000 }],
    status: 'PLACED',
    deliveryAddress: {
      label: 'Casa',
      street: 'Av. Siempre Viva',
      number: '742',
      locality: 'Springfield',
      postalCode: '1234',
      province: 'Buenos Aires',
    },
    deliveryNotes: 'Entregar por la tarde',
    permissions: ['ACCEPT', 'EDIT_ITEMS', 'SHIP'],
    timeline: [
      { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
    ],
    viewerRole: 'SELLER',
    ...overrides,
  };
}

function renderOrderDetail(orderId = 'order-1') {
  return renderWithCart(
    <Routes>
      <Route path="/pedidos/:orderId" element={<OrderDetail />} />
    </Routes>,
    { initialEntries: [`/pedidos/${orderId}`], withCartProvider: false },
  );
}

type ApiHandlers = {
  getDetail?: () => Promise<Response>;
  receive?: () => Promise<Response>;
  accept?: () => Promise<Response>;
  putItems?: (body: Record<string, unknown>) => Promise<Response>;
  ship?: () => Promise<Response>;
  catalog?: (url: URL) => Promise<Response>;
};

function installApi(handlers: ApiHandlers = {}) {
  const calls: {
    method: string;
    pathname: string;
    url: URL;
    headers: Record<string, string>;
    body: Record<string, unknown>;
  }[] = [];

  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = toUrl(input);
    const method = init?.method ?? 'GET';
    const body =
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : {};
    const headers = (init?.headers ?? {}) as Record<string, string>;

    calls.push({ method, pathname: url.pathname, url, headers, body });

    if (url.pathname === '/orders/purchases/order-1' && method === 'GET') {
      return handlers.getDetail ? handlers.getDetail() : Promise.resolve(jsonResponse(buildDetail()));
    }

    if (url.pathname === '/orders/purchases/order-1/receive' && method === 'POST') {
      return handlers.receive
        ? handlers.receive()
        : Promise.resolve(jsonResponse(buildDetail({ status: 'RECEIVED', permissions: [] })));
    }

    if (url.pathname === '/orders/sales/order-1/accept' && method === 'POST') {
      return handlers.accept
        ? handlers.accept()
        : Promise.resolve(
            jsonResponse(
              buildDetail({
                status: 'PREPARING',
                permissions: ['EDIT_ITEMS', 'SHIP'],
                timeline: [
                  { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
                  { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
                ],
              }),
            ),
          );
    }

    if (url.pathname === '/orders/sales/order-1/items' && method === 'PUT') {
      return handlers.putItems
        ? handlers.putItems(body)
        : Promise.resolve(jsonResponse(buildDetail({ status: 'PREPARING', permissions: ['EDIT_ITEMS', 'SHIP'] })));
    }

    if (url.pathname === '/orders/sales/order-1/ship' && method === 'POST') {
      return handlers.ship
        ? handlers.ship()
        : Promise.resolve(
            jsonResponse(
              buildDetail({
                status: 'SHIPPED',
                permissions: [],
                timeline: [
                  { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
                  { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
                  { eventType: 'SHIPPED', occurredAt: '2026-12-31T16:00:00Z', actorRole: 'SELLER' },
                ],
              }),
            ),
          );
    }

    if (url.pathname === '/catalog/publication' && method === 'GET') {
      return handlers.catalog
        ? handlers.catalog(url)
        : Promise.resolve(jsonResponse({ items: [], page: 1, size: 12, totalItems: 0, totalPages: 0 }));
    }

    return Promise.resolve(jsonResponse({}, 404));
  });

  return calls;
}

describe('OrderDetail', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=order-detail-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('shows loading and then the complete buyer detail with mixed currencies, timeline, flyer and receive action', async () => {
    const detail = buildDetail({
      status: 'SHIPPED',
      viewerRole: 'BUYER',
      permissions: ['RECEIVE'],
      items: [arsItem, usdItem],
      totalsByCurrency: [
        { currency: 'ARS', total: 2000 },
        { currency: 'USD', total: 20 },
      ],
      timeline: [
        { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
        { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
        { eventType: 'SHIPPED', occurredAt: '2026-12-31T16:00:00Z', actorRole: 'SELLER' },
      ],
    });
    let resolveDetail: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveDetail = resolve;
    });
    installApi({ getDetail: () => pending });

    renderOrderDetail();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando pedido…');
    resolveDetail(jsonResponse(detail));

    expect(await screen.findByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
    expect(screen.getAllByText('Enviado').length).toBeGreaterThan(0);
    expect(screen.getByText('Zapatillas urbanas')).toBeInTheDocument();
    expect(screen.getByText('Billetera')).toBeInTheDocument();
    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText('Total en USD')).toBeInTheDocument();
    expect(
      screen.getByText('Casa: Av. Siempre Viva 742, Springfield, Buenos Aires (1234)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Entregar por la tarde')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(4 + 2);
    expect(screen.getByText('Solo el vendedor puede realizar esta acción')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recibí el pedido' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aceptar pedido' })).not.toBeInTheDocument();
  });

  it('shows an error without actions and allows retrying', async () => {
    let detailAttempts = 0;
    installApi({
      getDetail: () => {
        detailAttempts += 1;

        return Promise.resolve(
          detailAttempts === 1
            ? jsonResponse({ code: 'ORDER_NOT_FOUND' }, 404)
            : jsonResponse(buildDetail()),
        );
      },
    });
    const user = userEvent.setup();

    renderOrderDetail();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No encontramos el pedido solicitado.',
    );
    expect(screen.queryByRole('button', { name: 'Aceptar pedido' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Recibí el pedido' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
  });

  it('lets the buyer confirm receipt and updates the screen to RECEIVED', async () => {
    const detail = buildDetail({
      status: 'SHIPPED',
      viewerRole: 'BUYER',
      permissions: ['RECEIVE'],
      timeline: [
        { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
        { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
        { eventType: 'SHIPPED', occurredAt: '2026-12-31T16:00:00Z', actorRole: 'SELLER' },
      ],
    });
    const received = buildDetail({
      status: 'RECEIVED',
      viewerRole: 'BUYER',
      permissions: [],
      timeline: [
        ...detail.timeline,
        { eventType: 'RECEIVED', occurredAt: '2026-12-31T17:00:00Z', actorRole: 'BUYER' },
      ],
    });
    const calls = installApi({
      getDetail: () => Promise.resolve(jsonResponse(detail)),
      receive: () => Promise.resolve(jsonResponse(received)),
    });
    const user = userEvent.setup();

    renderOrderDetail();

    await user.click(await screen.findByRole('button', { name: 'Recibí el pedido' }));

    await waitFor(() => expect(screen.getAllByText('Recibido').length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: 'Recibí el pedido' })).not.toBeInTheDocument();
    const receiveCall = calls.find(
      (call) => call.pathname === '/orders/purchases/order-1/receive',
    );

    expect(receiveCall?.method).toBe('POST');
    expect(receiveCall?.headers['X-XSRF-TOKEN']).toBe('order-detail-token');
  });

  it('accepts, edits, adds from the catalog, saves, confirms and ships a seller order', async () => {
    const placed = buildDetail({ status: 'PLACED', viewerRole: 'SELLER', permissions: ['ACCEPT'] });
    const preparing = buildDetail({
      status: 'PREPARING',
      viewerRole: 'SELLER',
      permissions: ['EDIT_ITEMS', 'SHIP'],
      items: [{ ...arsItem, quantity: 1 }],
      totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
      timeline: [
        { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
        { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
      ],
    });
    const saved = buildDetail({
      status: 'PREPARING',
      viewerRole: 'SELLER',
      permissions: ['EDIT_ITEMS', 'SHIP'],
      items: [{ ...arsItem, quantity: 2 }, scargItem],
      totalsByCurrency: [{ currency: 'ARS', total: 2500 }],
    });
    const shipped = buildDetail({
      status: 'SHIPPED',
      viewerRole: 'SELLER',
      permissions: [],
      items: saved.items,
      totalsByCurrency: saved.totalsByCurrency,
      timeline: [
        { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
        { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
        { eventType: 'SHIPPED', occurredAt: '2026-12-31T16:00:00Z', actorRole: 'SELLER' },
      ],
    });
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const calls = installApi({
      getDetail: () => Promise.resolve(jsonResponse(placed)),
      accept: () => Promise.resolve(jsonResponse(preparing)),
      putItems: () => Promise.resolve(jsonResponse(saved)),
      ship: () => Promise.resolve(jsonResponse(shipped)),
      catalog: (url) =>
        Promise.resolve(
          jsonResponse({
            items: [
              {
                id: 'product-3',
                slug: 'bufanda-slug',
                publicId: 'pub-3',
                name: 'Bufanda',
                price: 500,
                currency: 'ARS',
                stock: 3,
                category: null,
                images: [],
              },
            ],
            page: Number(url.searchParams.get('page') ?? '1'),
            size: 12,
            totalItems: 1,
            totalPages: 1,
          }),
        ),
    });
    const user = userEvent.setup();

    renderOrderDetail();

    await user.click(await screen.findByRole('button', { name: 'Aceptar pedido' }));

    expect(await screen.findByRole('heading', { name: 'Editar productos' })).toBeInTheDocument();
    expect(screen.getByText('Solo el comprador puede confirmar la recepción')).toBeInTheDocument();

    const quantityInput = screen.getByLabelText('Cantidad de Zapatillas urbanas');

    await user.clear(quantityInput);
    await user.type(quantityInput, '2');

    expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled();
    expect(screen.getByText('Guardá los cambios antes de enviar el pedido.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Agregar productos' }));
    expect(await screen.findByText('Bufanda')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Agregar Bufanda' }));

    expect(screen.queryByRole('heading', { name: 'Buscar productos' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Cantidad de Bufanda')).toHaveValue('1');

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeEnabled(),
    );
    const putCall = calls.find(
      (call) => call.pathname === '/orders/sales/order-1/items' && call.method === 'PUT',
    );

    expect(putCall?.body).toEqual({
      items: [
        { productId: 'product-1', quantity: 2 },
        { productId: 'product-3', quantity: 1 },
      ],
    });
    expect(screen.getAllByText(/Total en ARS/).length).toBeGreaterThan(0);
    expect(screen.getByText(/2\.500,00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    const dialog = screen.getByRole('dialog', { name: '¿Enviar el pedido?' });

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(calls.some((call) => call.pathname === '/orders/sales/order-1/ship')).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    await waitFor(() => expect(screen.getAllByText('Enviado').length).toBeGreaterThan(0));
    expect(screen.queryByRole('heading', { name: 'Editar productos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enviar pedido' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aceptar pedido' })).not.toBeInTheDocument();

    const shipCall = calls.find(
      (call) => call.pathname === '/orders/sales/order-1/ship' && call.method === 'POST',
    );

    expect(shipCall).toBeDefined();
    expect(calls.every((call) => !call.url.pathname.includes('notifications'))).toBe(true);
    expect(
      calls.every(
        (call) =>
          call.url.pathname.startsWith('/orders/') || call.url.pathname === '/catalog/publication',
      ),
    ).toBe(true);
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('shows no buyer actions in PREPARING and keeps prices read-only', async () => {
    const detail = buildDetail({
      status: 'PREPARING',
      viewerRole: 'BUYER',
      permissions: ['RECEIVE', 'ACCEPT', 'EDIT_ITEMS', 'SHIP'],
    });
    installApi({ getDetail: () => Promise.resolve(jsonResponse(detail)) });

    renderOrderDetail();

    expect(await screen.findByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Editar productos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Recibí el pedido' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enviar pedido' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aceptar pedido' })).not.toBeInTheDocument();
    expect(screen.getByText('Solo el vendedor puede realizar esta acción')).toBeInTheDocument();
  });

  it('keeps the visible state when shipping fails after confirmation', async () => {
    const preparing = buildDetail({
      status: 'PREPARING',
      viewerRole: 'SELLER',
      permissions: ['EDIT_ITEMS', 'SHIP'],
    });
    installApi({
      getDetail: () => Promise.resolve(jsonResponse(preparing)),
      ship: () => Promise.resolve(jsonResponse({ code: 'CONFLICT' }, 409)),
    });
    const user = userEvent.setup();

    renderOrderDetail();

    await user.click(await screen.findByRole('button', { name: 'Enviar pedido' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('El pedido cambió de estado');
    expect(screen.getByRole('heading', { name: 'Editar productos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeEnabled();
  });
});
