import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { postAcceptOrder } from '../../../shared/api/orders/post-accept-order/post-accept-order';
import { postReceiveOrder } from '../../../shared/api/orders/post-receive-order/post-receive-order';
import { postShipOrder } from '../../../shared/api/orders/post-ship-order/post-ship-order';
import type { OrderDetail } from '../../../shared/api/orders/types';
import { OrderActions } from './OrderActions';

vi.mock('../../../shared/api/orders/post-receive-order/post-receive-order');
vi.mock('../../../shared/api/orders/post-accept-order/post-accept-order');
vi.mock('../../../shared/api/orders/post-ship-order/post-ship-order');

const postReceiveMock = vi.mocked(postReceiveOrder);
const postAcceptMock = vi.mocked(postAcceptOrder);
const postShipMock = vi.mocked(postShipOrder);

function buildDetail(overrides: Partial<OrderDetail> = {}): OrderDetail {
  return {
    id: 'order-1',
    createdAt: '2026-12-31T14:00:00Z',
    shopName: 'Bazar del Sur',
    sellerAccountId: 'seller-1',
    items: [
      {
        productId: 'product-1',
        name: 'Zapatillas urbanas',
        unitPrice: 1000,
        currency: 'ARS',
        quantity: 1,
        stock: 5,
      },
    ],
    totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
    status: 'SHIPPED',
    deliveryAddress: {
      street: 'Calle 1',
      number: '10',
      locality: 'Centro',
      postalCode: '5000',
      province: 'Córdoba',
    },
    deliveryNotes: null,
    permissions: ['RECEIVE', 'ACCEPT', 'EDIT_ITEMS', 'SHIP'],
    timeline: [],
    viewerRole: 'BUYER',
    ...overrides,
  };
}

function buildProps(detail = buildDetail()) {
  return {
    orderId: 'order-1',
    detail,
    onDetailUpdated: vi.fn(),
    refreshDetail: vi.fn().mockResolvedValue(detail),
  };
}

describe('OrderActions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows receive only for a buyer in SHIPPED with RECEIVE and updates the detail', async () => {
    const detail = buildDetail({ status: 'SHIPPED', viewerRole: 'BUYER', permissions: ['RECEIVE'] });
    const received = { ...detail, status: 'RECEIVED' as const, permissions: [] };
    postReceiveMock.mockResolvedValue(received);
    const onDetailUpdated = vi.fn();
    const user = userEvent.setup();

    render(
      <OrderActions
        {...buildProps(detail)}
        onDetailUpdated={onDetailUpdated}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Recibí el pedido' }));

    await waitFor(() => expect(onDetailUpdated).toHaveBeenCalledWith(received));
    expect(postReceiveMock).toHaveBeenCalledWith('order-1');
  });

  it('refreshes the detail when receive returns an empty response', async () => {
    const detail = buildDetail({ status: 'SHIPPED', viewerRole: 'BUYER', permissions: ['RECEIVE'] });
    const refreshed = { ...detail, status: 'RECEIVED' as const, permissions: [] };
    postReceiveMock.mockResolvedValue(null);
    const refreshDetail = vi.fn().mockResolvedValue(refreshed);
    const onDetailUpdated = vi.fn();

    render(
      <OrderActions
        {...buildProps(detail)}
        refreshDetail={refreshDetail}
        onDetailUpdated={onDetailUpdated}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Recibí el pedido' }));

    await waitFor(() => expect(onDetailUpdated).toHaveBeenCalledWith(refreshed));
    expect(refreshDetail).toHaveBeenCalledOnce();
  });

  it.each(['PLACED', 'PREPARING', 'RECEIVED'] as const)(
    'shows no buyer actions in %s even with extra permissions',
    (status) => {
      render(
        <OrderActions
          {...buildProps(
            buildDetail({
              status,
              viewerRole: 'BUYER',
              permissions: ['RECEIVE', 'ACCEPT', 'EDIT_ITEMS', 'SHIP'],
            }),
          )}
        />,
      );

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    },
  );

  it.each(['SHIPPED', 'RECEIVED'] as const)(
    'shows no seller actions in %s even with extra permissions',
    (status) => {
      render(
        <OrderActions
          {...buildProps(
            buildDetail({
              status,
              viewerRole: 'SELLER',
              permissions: ['RECEIVE', 'ACCEPT', 'EDIT_ITEMS', 'SHIP'],
            }),
          )}
        />,
      );

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    },
  );

  it('shows accept for a seller in PLACED only when permitted and updates detail', async () => {
    const detail = buildDetail({ status: 'PLACED', viewerRole: 'SELLER', permissions: ['ACCEPT'] });
    const accepted = { ...detail, status: 'PREPARING' as const };
    postAcceptMock.mockResolvedValue(accepted);
    const onDetailUpdated = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <OrderActions {...buildProps(detail)} onDetailUpdated={onDetailUpdated} />,
    );

    await user.click(screen.getByRole('button', { name: 'Aceptar pedido' }));
    await waitFor(() => expect(onDetailUpdated).toHaveBeenCalledWith(accepted));

    rerender(
      <OrderActions
        {...buildProps({ ...detail, permissions: [] })}
      />,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('asks confirmation before shipping and keeps state on cancel', async () => {
    const detail = buildDetail({ status: 'PREPARING', viewerRole: 'SELLER', permissions: ['SHIP'] });
    const user = userEvent.setup();

    render(<OrderActions {...buildProps(detail)} />);

    await user.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect(screen.getByRole('dialog', { name: '¿Enviar el pedido?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(postShipMock).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeEnabled();
  });

  it('ships after confirmation and prevents duplicate submissions while in progress', async () => {
    const detail = buildDetail({ status: 'PREPARING', viewerRole: 'SELLER', permissions: ['SHIP'] });
    const shipped = { ...detail, status: 'SHIPPED' as const };
    let resolveShip: (detail: OrderDetail | null) => void = () => undefined;
    const pending = new Promise<OrderDetail | null>((resolve) => {
      resolveShip = resolve;
    });
    postShipMock.mockReturnValue(pending);
    const onDetailUpdated = vi.fn();
    const user = userEvent.setup();

    render(
      <OrderActions {...buildProps(detail)} onDetailUpdated={onDetailUpdated} />,
    );

    await user.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Enviando pedido…' })).toBeDisabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Enviando pedido…' }));
    expect(postShipMock).toHaveBeenCalledTimes(1);

    resolveShip(shipped);

    await waitFor(() => expect(onDetailUpdated).toHaveBeenCalledWith(shipped));
  });

  it('blocks shipping with unsaved changes or validation errors', () => {
    const detail = buildDetail({ status: 'PREPARING', viewerRole: 'SELLER', permissions: ['SHIP'] });

    const { rerender } = render(
      <OrderActions {...buildProps(detail)} hasUnsavedChanges />,
    );

    expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled();
    expect(screen.getByText('Guardá los cambios antes de enviar el pedido.')).toBeInTheDocument();

    rerender(
      <OrderActions {...buildProps(detail)} hasValidationErrors />,
    );
    expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled();
  });

  it('shows an accessible Spanish error and keeps the action available to retry', async () => {
    const detail = buildDetail({ status: 'PLACED', viewerRole: 'SELLER', permissions: ['ACCEPT'] });
    postAcceptMock.mockRejectedValue(new Error('network down'));
    const user = userEvent.setup();

    render(<OrderActions {...buildProps(detail)} />);

    await user.click(screen.getByRole('button', { name: 'Aceptar pedido' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('conectar');
    expect(screen.getByRole('button', { name: 'Aceptar pedido' })).toBeEnabled();
  });
});
