export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function buildOrderDetail(overrides: Record<string, unknown> = {}) {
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
        stock: 2,
      },
    ],
    totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
    status: 'PREPARING',
    deliveryAddress: {
      street: 'Av. Siempre Viva',
      number: '742',
      locality: 'Springfield',
      postalCode: '1234',
      province: 'Buenos Aires',
    },
    deliveryNotes: null,
    permissions: ['ACCEPT'],
    timeline: [
      { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
    ],
    viewerRole: 'SELLER',
    ...overrides,
  };
}
