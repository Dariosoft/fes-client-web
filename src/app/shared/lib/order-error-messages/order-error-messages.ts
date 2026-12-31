import { OrdersApiError } from '../../api/orders/orders-http';

const ORDER_ERROR_MESSAGES = {
  unauthorized: 'Tu sesión expiró. Iniciá sesión nuevamente para continuar.',
  forbidden: 'No tenés permiso para realizar esta acción.',
  notFound: 'No encontramos el pedido solicitado.',
  conflict: 'El pedido cambió de estado. Recargá la página e intentá nuevamente.',
  network: 'No se pudo conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
  general: 'Ocurrió un error al procesar la solicitud. Intentá nuevamente.',
} as const;

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }

  return error instanceof Error && /fetch|network/i.test(error.message);
}

export function getOrderErrorMessage(error: unknown): string {
  if (error instanceof OrdersApiError) {
    if (error.status === 401) {
      return ORDER_ERROR_MESSAGES.unauthorized;
    }

    if (error.status === 403) {
      return ORDER_ERROR_MESSAGES.forbidden;
    }

    if (error.status === 404) {
      return ORDER_ERROR_MESSAGES.notFound;
    }

    if (error.status === 409) {
      return ORDER_ERROR_MESSAGES.conflict;
    }

    return ORDER_ERROR_MESSAGES.general;
  }

  if (isNetworkError(error)) {
    return ORDER_ERROR_MESSAGES.network;
  }

  return ORDER_ERROR_MESSAGES.general;
}
