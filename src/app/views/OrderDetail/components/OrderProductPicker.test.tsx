import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublications } from '../../../shared/api/catalog/get-publications/get-publications';
import type { Publication } from '../../../shared/api/catalog/types';
import { OrderProductPicker } from './OrderProductPicker';

vi.mock('../../../shared/api/catalog/get-publications/get-publications');

const getPublicationsMock = vi.mocked(getPublications);

const publications: Publication[] = [
  {
    id: 'product-1',
    slug: 'product-1-slug',
    publicId: 'pub-product-1',
    name: 'Mesa ratona',
    price: 1000,
    currency: 'ARS',
    stock: 3,
    category: null,
    images: [],
  },
  {
    id: 'product-2',
    slug: 'product-2-slug',
    publicId: 'pub-product-2',
    name: 'Lámpara',
    price: 20,
    currency: 'USD',
    stock: null,
    category: null,
    images: [],
  },
  {
    id: 'product-3',
    slug: 'product-3-slug',
    publicId: 'pub-product-3',
    name: 'Sillón',
    price: 500,
    currency: 'ARS',
    stock: 0,
    category: null,
    images: [],
  },
];

function response(items: Publication[]) {
  return { items, page: 1, size: 12, totalItems: items.length, totalPages: 1 };
}

function buildProps(overrides: Record<string, unknown> = {}) {
  return {
    sellerAccountId: 'seller-1',
    existingProductIds: ['product-2'],
    onSelect: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };
}

describe('OrderProductPicker', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows loading and then queries the public seller publications with debounce', async () => {
    getPublicationsMock.mockResolvedValue(response(publications));
    render(<OrderProductPicker {...buildProps()} />);

    expect(screen.getByRole('status')).toHaveTextContent('Buscando productos…');

    expect(await screen.findByText('Mesa ratona')).toBeInTheDocument();
    const firstCall = getPublicationsMock.mock.calls[0]?.[0];

    expect(firstCall).toMatchObject({
      sellerAccountId: 'seller-1',
      name: '',
      page: 1,
      size: 12,
    });
    expect(firstCall?.signal).toBeInstanceOf(AbortSignal);
  });

  it('queries by name after typing', async () => {
    getPublicationsMock.mockResolvedValue(response([]));
    const user = userEvent.setup();

    render(<OrderProductPicker {...buildProps()} />);
    await screen.findByText('No se encontraron productos');

    await user.type(
      screen.getByLabelText('Buscar productos por nombre'),
      'mesa',
    );

    await waitFor(() =>
      expect(getPublicationsMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ sellerAccountId: 'seller-1', name: 'mesa' }),
      ),
    );
  });

  it('shows price and stock and selects an available product without duplicating', async () => {
    getPublicationsMock.mockResolvedValue(response(publications));
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(<OrderProductPicker {...buildProps({ onSelect })} />);

    expect(await screen.findByText('Mesa ratona')).toBeInTheDocument();
    expect(screen.getByText(/Precio:.*\$\s1\.000,00/)).toBeInTheDocument();
    expect(screen.getByText('Stock: 3 disponibles')).toBeInTheDocument();
    expect(screen.getByText('Stock: Disponible')).toBeInTheDocument();
    expect(screen.getByText('Stock: Sin stock')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Ya está en el pedido Lámpara' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sin stock Sillón' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Agregar Mesa ratona' }));

    expect(onSelect).toHaveBeenCalledWith({
      productId: 'product-1',
      name: 'Mesa ratona',
      unitPrice: 1000,
      currency: 'ARS',
      quantity: 1,
      stock: 3,
    });
  });

  it('shows the empty state in Spanish', async () => {
    getPublicationsMock.mockResolvedValue(response([]));
    render(<OrderProductPicker {...buildProps()} />);

    expect(await screen.findByText('No se encontraron productos')).toBeInTheDocument();
  });

  it('shows an error state with retry', async () => {
    getPublicationsMock.mockRejectedValueOnce(new Error('network down'));
    getPublicationsMock.mockResolvedValueOnce(response(publications));
    const user = userEvent.setup();

    render(<OrderProductPicker {...buildProps()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar los productos',
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Mesa ratona')).toBeInTheDocument();
  });

  it('aborts the request on unmount and calls onClose', async () => {
    let capturedSignal: AbortSignal | undefined;

    getPublicationsMock.mockImplementation((input) => {
      capturedSignal = input.signal;

      return new Promise(() => undefined);
    });

    const onClose = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<OrderProductPicker {...buildProps({ onClose })} />);

    await waitFor(() => expect(capturedSignal).toBeDefined());
    expect(capturedSignal?.aborted).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Cerrar buscador' }));
    expect(onClose).toHaveBeenCalledOnce();

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
