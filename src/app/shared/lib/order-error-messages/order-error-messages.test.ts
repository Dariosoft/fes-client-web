import { describe, expect, it } from 'vitest';
import { OrdersApiError } from '../../api/orders/orders-http';
import { getOrderErrorMessage } from './order-error-messages';

describe('getOrderErrorMessage', () => {
  it('maps authentication, permission, missing and conflict errors to Spanish', () => {
    expect(getOrderErrorMessage(new OrdersApiError(401, 'UNAUTHORIZED'))).toContain(
      'sesión',
    );
    expect(getOrderErrorMessage(new OrdersApiError(403, 'FORBIDDEN'))).toContain(
      'permiso',
    );
    expect(getOrderErrorMessage(new OrdersApiError(404, 'NOT_FOUND'))).toContain(
      'pedido',
    );
    expect(getOrderErrorMessage(new OrdersApiError(409, 'CONFLICT'))).toContain(
      'estado',
    );
  });

  it('maps network failures and unknown errors to Spanish without technical details', () => {
    const network = getOrderErrorMessage(new TypeError('Failed to fetch'));
    const generic = getOrderErrorMessage(new Error('stack trace SECRET'));
    const server = getOrderErrorMessage(new OrdersApiError(500, 'INTERNAL'));

    expect(network).toContain('conectar');
    expect(network).not.toContain('Failed to fetch');
    expect(generic).toContain('Intentá nuevamente');
    expect(generic).not.toContain('SECRET');
    expect(server).toContain('Intentá nuevamente');
    expect(server).not.toContain('INTERNAL');
  });

  it('handles non-error values', () => {
    expect(getOrderErrorMessage('boom')).toContain('Intentá nuevamente');
    expect(getOrderErrorMessage(undefined)).toContain('Intentá nuevamente');
  });
});
