import { describe, expect, it } from 'vitest';
import { buildOrderRequest } from './build-order-request';

describe('buildOrderRequest', () => {
  it('builds the order payload with only productId and quantity items', () => {
    const request = buildOrderRequest({
      tenantId: 'seller-1',
      items: [
        { productId: 'product-ars', quantity: 2 },
        { productId: 'product-usd', quantity: 1 },
      ],
      deliveryAddress: {
        label: ' Casa ',
        street: ' Av. Siempre Viva ',
        number: ' 742 ',
        locality: ' Springfield ',
        postalCode: ' 1234 ',
        province: ' Buenos Aires ',
      },
      deliveryNotes: '  Entregar por la tarde  ',
    });

    expect(request).toEqual({
      tenantId: 'seller-1',
      items: [
        { productId: 'product-ars', quantity: 2 },
        { productId: 'product-usd', quantity: 1 },
      ],
      deliveryAddress: {
        label: 'Casa',
        street: 'Av. Siempre Viva',
        number: '742',
        locality: 'Springfield',
        postalCode: '1234',
        province: 'Buenos Aires',
      },
      deliveryNotes: 'Entregar por la tarde',
    });
    expect(request.items[0]).not.toHaveProperty('unitPrice');
    expect(request.items[0]).not.toHaveProperty('currency');
    expect(request.deliveryAddress).not.toHaveProperty('deliveryNotes');
  });

  it('omits empty notes and empty address labels', () => {
    const request = buildOrderRequest({
      tenantId: 'seller-1',
      items: [{ productId: 'product-1', quantity: 1 }],
      deliveryAddress: {
        label: '   ',
        street: 'Calle 1',
        number: '10',
        locality: 'Centro',
        postalCode: '5000',
        province: 'Córdoba',
      },
      deliveryNotes: '   ',
    });

    expect(request).not.toHaveProperty('deliveryNotes');
    expect(request.deliveryAddress).not.toHaveProperty('label');
  });

  it('keeps all mixed-currency items in a single order payload', () => {
    const request = buildOrderRequest({
      tenantId: 'seller-1',
      items: [
        { productId: 'p1', quantity: 1 },
        { productId: 'p2', quantity: 2 },
        { productId: 'p3', quantity: 3 },
      ],
      deliveryAddress: {
        street: 'Calle 1',
        number: '10',
        locality: 'Centro',
        postalCode: '5000',
        province: 'Córdoba',
      },
    });

    expect(request.items).toHaveLength(3);
  });
});
