export const QUICK_ADD_PILL_AUTO_CLOSE_MS = 1500;

export const CART_COPY = {
  sidebarLabel: 'Carrito',
  globalTitle: 'Mis Reservas',
  shopTitlePrefix: 'Reserva en',
  shopTitleFallback: 'Reserva',
  closeLabel: 'Cerrar carrito',
  globalEmptyTitle: 'Tu carrito está vacío',
  globalEmptyHint: 'Agregá productos desde las tiendas para verlos acá',
  shopEmpty: 'Tu carrito de esta tienda está vacío',
  removeCartTitle: '¿Eliminar el carrito?',
  removeCartConfirm: 'Eliminar carrito',
  removeItemTitle: '¿Quitar producto?',
  removeItemConfirm: 'Quitar',
  cancel: 'Cancelar',
  quantityLabel: 'Cantidad',
  addToCart: 'Agregar al carrito',
  continueShopping: 'Continuar la compra',
  outOfStockMessage: 'No disponible por falta de stock',
  addSuccess: 'Producto agregado al carrito',
  addError: 'No se pudo agregar el producto al carrito',
  cartRemoved: 'Carrito eliminado',
  itemRemoved: 'Producto eliminado del carrito',
  totalsLabel: 'Totales del carrito',
  unitPriceLabel: 'Precio unitario',
  lineTotalLabel: 'Total de la línea',
} as const;

export function buildShopCartTitle(shopName: string): string {
  const trimmed = shopName.trim();

  return trimmed.length > 0 ? `${CART_COPY.shopTitlePrefix} ${trimmed}` : CART_COPY.shopTitleFallback;
}

export function buildGlobalCartButtonLabel(count: number): string {
  return `Abrir carrito, ${String(count)} ${count === 1 ? 'carrito' : 'carritos'}`;
}

export function buildShopCartButtonLabel(units: number): string {
  return `Abrir carrito, ${String(units)} ${units === 1 ? 'unidad' : 'unidades'} en esta tienda`;
}

export function buildRemoveCartLabel(shopName: string): string {
  return `Eliminar carrito de ${shopName}`;
}

export function buildRemoveCartMessage(shopName: string): string {
  return `Se eliminará el carrito de ${shopName}.`;
}

export function buildRemoveItemMessage(productName: string): string {
  return `Se quitará ${productName} del carrito.`;
}

export function buildDecreaseQuantityLabel(productName: string): string {
  return `Reducir cantidad de ${productName}`;
}

export function buildIncreaseQuantityLabel(productName: string): string {
  return `Aumentar cantidad de ${productName}`;
}

export function buildRemoveItemLabel(productName: string): string {
  return `Quitar ${productName} del carrito`;
}

export function buildQuickAddLabel(productName: string): string {
  return `Agregar ${productName} al carrito`;
}

export function buildQuickAddQuantityLabel(productName: string, quantity: number): string {
  return `Editar cantidad de ${productName} en el carrito, ${String(quantity)} ${quantity === 1 ? 'unidad' : 'unidades'}`;
}

export function buildCurrencyTotalLabel(currency: string): string {
  return `Total en ${currency}`;
}

export function buildUnitCountLabel(units: number): string {
  return `${String(units)} ${units === 1 ? 'unidad' : 'unidades'}`;
}
