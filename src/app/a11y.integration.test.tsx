import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithCart } from '../test/render-with-cart';
import type { OrderDetail as OrderDetailModel } from './shared/api/orders/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from './shared/lib/cart/cart-constants';
import type { ShopCart } from './shared/lib/cart/cart-types';
import { Checkout } from './views/Checkout/Checkout';
import { OrderDetail } from './views/OrderDetail/OrderDetail';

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

const cart: ShopCart = {
  sellerAccountId: 'seller-1',
  shopSlug: 'bazar-del-sur-b7k2m9',
  shopName: 'Bazar del Sur',
  updatedAt: Date.now(),
  items: [
    {
      productId: 'product-1',
      name: 'Zapatillas urbanas con un nombre muy largo para probar 320 px',
      unitPrice: 1000,
      currency: 'ARS',
      quantity: 2,
      stock: 5,
    },
  ],
};

const detail: OrderDetailModel = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur con un nombre muy largo para probar 320 px',
  sellerAccountId: 'seller-1',
  items: [
    {
      productId: 'product-1',
      name: 'Zapatillas urbanas con un nombre muy largo para probar 320 px',
      unitPrice: 1000,
      currency: 'ARS',
      quantity: 1,
      stock: 5,
    },
  ],
  totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
  status: 'PREPARING',
  deliveryAddress: {
    label: 'Casa',
    street: 'Avenida Siempre Viva con un nombre muy largo para probar 320 px',
    number: '742',
    locality: 'Springfield',
    postalCode: '1234',
    province: 'Buenos Aires',
  },
  deliveryNotes: 'Entregar por la tarde con instrucciones muy largas para probar 320 px',
  permissions: ['EDIT_ITEMS', 'SHIP'],
  timeline: [
    { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
  ],
  viewerRole: 'SELLER',
};

function horizontalOverflowRisk(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLElement>('section, article, header, li'))
    .filter((element) => !element.className.includes('min-w-0'))
    .map((element) => element.tagName);
}

describe('accessibility and responsive basics', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=a11y-token; path=/';
    localStorage.clear();
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it('keeps checkout controls labelled, 44px tall, keyboard reachable and errors announced', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/addresses') {
        return Promise.resolve(jsonResponse([]));
      }

      if (url.pathname === '/orders/purchases' && init?.method === 'POST') {
        return Promise.resolve(jsonResponse({ id: 'order-1' }));
      }

      return Promise.resolve(jsonResponse({}, 404));
    });
    const user = userEvent.setup();
    const initialStorage = {
      [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts: [cart] }),
    };

    const { container } = renderWithCart(
      <Routes>
        <Route path="/checkout/:sellerAccountId" element={<Checkout />} />
      </Routes>,
      {
        initialEntries: ['/checkout/seller-1'],
        initialStorage,
      },
    );

    const newRadio = await screen.findByRole('radio', { name: 'Cargar dirección nueva' });

    expect(newRadio.closest('label')).toHaveClass('min-h-11');
    expect(newRadio.className).toContain('focus-visible:outline');

    await user.click(newRadio);

    for (const label of [
      /Nombre de la dirección/,
      'Calle',
      'Número',
      'Localidad',
      'Código postal',
      'Provincia',
      'Observaciones (opcional)',
    ]) {
      expect(screen.getByLabelText(label)).toHaveClass('min-h-11');
    }

    const submit = screen.getByRole('button', { name: 'Enviar a WhatsApp' });
    const notes = screen.getByLabelText('Observaciones (opcional)');
    const street = screen.getByLabelText('Calle');

    expect(submit).toHaveClass('min-h-11', 'focus-visible:outline-2');
    expect(notes).toHaveClass('min-h-11', 'focus-visible:outline-2');
    expect(street).toHaveClass('min-h-11', 'focus-visible:outline-2');

    fireEvent.submit(submit.closest('form') as HTMLFormElement);

    expect(
      await screen.findByText('Completá los campos obligatorios de la dirección.'),
    ).toHaveAttribute('role', 'alert');
    expect(street).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Calle')).toHaveAccessibleDescription('Ingresá la calle.');

    newRadio.focus();
    await user.tab();
    expect(screen.getByLabelText(/Nombre de la dirección/)).toHaveFocus();
    await user.tab();
    expect(street).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Número')).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Localidad')).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Código postal')).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Provincia')).toHaveFocus();
    await user.tab();
    expect(notes).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Enviar a WhatsApp' })).toHaveFocus();

    expect(container.querySelector('section')).toHaveClass('min-w-0');
    expect(horizontalOverflowRisk(container)).not.toContain('ARTICLE');
  });

  it('keeps order detail controls accessible, 44px tall, errors announced and long content contained', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/orders/purchases/order-1') {
        return Promise.resolve(jsonResponse(detail));
      }

      return Promise.resolve(jsonResponse({}, 404));
    });
    const user = userEvent.setup();

    const { container } = renderWithCart(
      <Routes>
        <Route path="/pedidos/:orderId" element={<OrderDetail />} />
      </Routes>,
      { initialEntries: ['/pedidos/order-1'], withCartProvider: false },
    );

    expect(await screen.findByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(4);
    expect(
      screen.getAllByText(/nombre muy largo/).every((node) => node.className.includes('break-words')),
    ).toBe(true);

    const quantityInput = screen.getByLabelText(/Cantidad de Zapatillas urbanas/);
    const saveButton = screen.getByRole('button', { name: 'Guardar cambios' });
    const addButton = screen.getByRole('button', { name: 'Agregar productos' });
    const shipButton = screen.getByRole('button', { name: 'Enviar pedido' });

    expect(quantityInput).toHaveClass('min-h-11', 'focus-visible:outline-2');
    expect(saveButton).toHaveClass('min-h-11', 'focus-visible:outline-2');
    expect(addButton).toHaveClass('min-h-11', 'focus-visible:outline-2');
    expect(shipButton).toHaveClass('min-h-11', 'focus-visible:outline-2');

    await user.clear(quantityInput);
    await user.type(quantityInput, '0');

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('La cantidad debe ser'));

    expect(quantityInput).toHaveAttribute('aria-invalid', 'true');
    expect(quantityInput).toHaveAccessibleDescription(
      'La cantidad debe ser un número entero mayor o igual a 1.',
    );

    expect(container.querySelector('section')).toHaveClass('min-w-0');
    expect(horizontalOverflowRisk(container)).toEqual([]);
  });
});
