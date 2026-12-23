# Tasks 008 — Carrito de compras multi-tienda en el storefront

Desglose incremental de `specs/008-shopping-cart/plan.md` sobre la rama `008/feat-shopping-cart`. Cada tarea está pensada para 20–30 minutos e incluye sus pruebas. No se implementan compras, pedidos, pagos ni reservas; no se agregan dependencias, manifiestos ni endpoints. Completar en el orden de dependencias.

## Dominio del carrito (`shared/lib/cart`)

- [x] **T1. Crear los tipos y constantes del carrito.**
  **Depende de:** nada.
  **Cubre:** RF-10, RF-11, RF-13, RF-15.
  **Done when:** `src/app/shared/lib/cart/cart-types.ts` exporta `CartItem` (`productId`, `name`, `unitPrice`, `currency`, `quantity`, `stock: number | null`), `ShopCart` (`sellerAccountId`, `shopSlug`, `shopName`, `items`, `updatedAt`), `CartStorage` (`{ version: 1; carts: ShopCart[] }`), `CartCurrencyTotal` (`{ currency: string; total: number }`) y `CartRouteTarget` (`{ mode: 'global' } | { mode: 'shop'; shopSlug: string | null; sellerAccountId: string | null }`); `src/app/shared/lib/cart/cart-constants.ts` exporta `CART_STORAGE_KEY = 'fes-client-web:cart:v1'`, `CART_STORAGE_VERSION = 1` y `CART_TTL_MS = 2 * 60 * 60 * 1000`; no importa React ni APIs y el typecheck pasa.

- [x] **T2. Implementar `cart-storage` con validación y tolerancia a fallos.**
  **Depende de:** T1.
  **Cubre:** RF-12, RF-13, RF-15, RF-16, RF-17.
  **Done when:** `src/app/shared/lib/cart/cart-storage.ts` exporta `readCartStorage(storage)` y `writeCartStorage(storage, data)`; la lectura exige `version === 1` y `carts` arreglo, rechaza carritos sin `sellerAccountId`/`shopSlug`/`shopName` no vacíos, sin `items` arreglo o sin `updatedAt` finito positivo, descarta ítems inválidos (`productId`/`name`/`currency` no vacíos, `unitPrice` finito `>= 0`, `quantity` entero `>= 1`, `stock` `null` o entero `>= 0`) y descarta el carrito si queda sin ítems; aplica `pruneExpiredCarts(carts, Date.now())` antes de devolver; devuelve `{ version: 1, carts: [] }` si `getItem` o el parseo fallan; `writeCartStorage` envuelve `setItem` en `try/catch`; `cart-storage.test.ts` cubre almacenamiento vacío, JSON corrupto, versión incorrecta, carritos e ítems inválidos, expiración al leer, escritura correcta y excepciones de lectura/escritura.

- [x] **T3. Implementar `addCartItem` con topes de stock y `updatedAt`.**
  **Depende de:** T1.
  **Cubre:** RF-10, RF-11, RF-14, RF-23, RF-24, RF-25, RF-26, RF-27.
  **Done when:** `src/app/shared/lib/cart/cart-operations.ts` exporta `addCartItem(carts, shop, item, quantity, now)`; rechaza sin cambios si `quantity` no es entero `>= 1`, si `stock !== null && stock <= 0` o si el ítem existente ya alcanzó el stock; crea el carrito por `sellerAccountId` con `shopSlug` y `shopName` recibidos o reutiliza el existente; suma la cantidad al ítem del mismo `productId` sin duplicar la línea; limita la cantidad resultante con `Math.min(calculada, stock)` cuando `stock !== null` y no impone tope cuando `stock === null`; actualiza el snapshot del producto y `updatedAt = now` solo si hubo cambio efectivo y devuelve el mismo arreglo si no cambió; `cart-operations.test.ts` cubre carrito nuevo, tienda existente, duplicado, stock 0, stock nulo, excedente ajustado, incremento sin cambio y `updatedAt` solo en ediciones efectivas.

- [x] **T4. Implementar incremento, decremento y eliminación de ítems y carritos.**
  **Depende de:** T1, T3.
  **Cubre:** RF-14, RF-18, RF-46, RF-47, RF-48, RF-52.
  **Done when:** `cart-operations.ts` exporta `incrementCartItem(carts, sellerAccountId, productId, now)` que suma 1 solo si el ítem existe y `stock === null || (stock > 0 && quantity < stock)`; `decrementCartItem(carts, sellerAccountId, productId, now)` que resta 1 solo si `quantity > 1`; `removeCartItem(carts, sellerAccountId, productId, now)` que quita el ítem y descarta el carrito completo si queda vacío; `removeCart(carts, sellerAccountId)` que elimina el carrito de la tienda; todas devuelven sin cambios cuando la operación no aplica y fijan `updatedAt = now` solo en ediciones efectivas; `cart-operations.test.ts` cubre incremento en tope, stock 0, stock nulo, decremento en 1, decremento normal, quitar ítem intermedio, quitar último ítem y eliminar carrito.

- [x] **T5. Implementar poda de vencidos, conteo de unidades y totales por moneda.**
  **Depende de:** T1.
  **Cubre:** RF-8, RF-9, RF-15, RF-16, RF-34, RF-35, RF-44.
  **Done when:** `cart-operations.ts` exporta `pruneExpiredCarts(carts, now)` que conserva solo carritos con `now - updatedAt < CART_TTL_MS` (vence con `>= 7 200 000 ms`), `getCartUnitCount(cart)` que suma `quantity` de los ítems y `getCartTotalsByCurrency(cart)` que agrupa `unitPrice * quantity` por `currency` en orden de primera aparición devolviendo `CartCurrencyTotal[]`; `cart-operations.test.ts` cubre borde de 2 h, poda selectiva, carrito vacío, unidades y carrito con varias monedas.

- [x] **T6. Implementar la resolución de objetivo de ruta del carrito.**
  **Depende de:** nada.
  **Cubre:** RF-7, RF-8, RF-9, RF-32.
  **Done when:** `src/app/shared/lib/cart/cart-route-target.ts` resuelve `CartRouteTarget` con `matchPath` sobre `/`, `/publication/:productRef` (global) y `/shop/:shopSlug`, `/shop/:shopSlug/publication/:productRef` (tienda, con `shopSlug` extraído del parámetro), trata cualquier ruta desconocida como `{ mode: 'global' }` y no accede al DOM ni a APIs; `src/app/shared/lib/cart/cart-route-target.test.ts` cubre las cuatro rutas, ruta desconocida y extracción de `shopSlug`.

## Bloques reutilizables de UI

- [x] **T7. Añadir el lado configurable a `LeftOverlaySidebar`.**
  **Depende de:** nada.
  **Cubre:** RF-29, RF-30, RF-31.
  **Done when:** `src/app/shared/components/LeftOverlaySidebar/LeftOverlaySidebar.tsx` acepta `side?: 'left' | 'right'` con valor por defecto `'left'` y aplica la clase de panel correspondiente; `LeftOverlaySidebar.css` define `.sidebar-panel-left` cerrado en `translateX(-100%)`, `.sidebar-panel-right` cerrado en `translateX(100%)` con `margin-left: auto` y `.sidebar-panel-open` en `translateX(0)` conservando transición de 250 ms y reducción de movimiento; el foco inicial, cierre por botón/fondo/Escape, trampa de foco y restauración se mantienen; `LeftOverlaySidebar.test.tsx` verifica el lado izquierdo por defecto sin pasar `side`, el lado derecho y la regresión de cierre y foco.

- [x] **T8. Añadir `isSuspended` a `LeftOverlaySidebar` para ceder foco al modal.**
  **Depende de:** T7.
  **Cubre:** RF-31, RF-58, RF-59, RF-60.
  **Done when:** `LeftOverlaySidebar` acepta `isSuspended?: boolean` (por defecto `false`); mientras está suspendido no cierra con Escape, no cierra al pulsar el fondo, no ejecuta la trampa de foco, aplica `inert`/`aria-hidden` al panel y no restaura el foco; al dejar de estar suspendido sin cambiar `isOpen` no duplica listeners ni provoca cierres; `LeftOverlaySidebar.test.tsx` agrega casos de suspensión y confirma la regresión del comportamiento normal.

- [x] **T9. Crear `ConfirmDialog` accesible y reutilizable.**
  **Depende de:** nada.
  **Cubre:** RF-37, RF-39, RF-51, RF-53, RF-57, RF-58, RF-59, RF-60.
  **Done when:** `src/app/shared/components/ConfirmDialog/ConfirmDialog.tsx` recibe `isOpen`, `title`, `message`, `confirmLabel`, `cancelLabel`, `onConfirm` y `onCancel`; renderiza una superposición `fixed inset-0 z-[80]` con tarjeta `bg-card text-foreground border-2 border-border rounded-2xl` responsive desde 320 px y scroll interno; usa `role="dialog"`, `aria-modal="true"`, `aria-labelledby` y `aria-describedby`; al abrir enfoca el botón de cancelar, guarda el disparador, atrapa Tab/Shift+Tab, cierra con Escape o clic en el fondo llamando `onCancel` y llama `onConfirm` con el botón de confirmar; los botones miden al menos 44 px; restaura el foco al disparador si sigue conectado; escucha Escape/Tab en fase de captura; `ConfirmDialog.test.tsx` cubre semántica, foco inicial, trampa, Escape, fondo, confirmar, cancelar y restauración de foco.

- [x] **T10. Centralizar las copias en español del carrito.**
  **Depende de:** nada.
  **Cubre:** Requisitos no funcionales, RF-2, RF-3, RF-35, RF-44, RF-54, RF-57.
  **Done when:** `src/app/shared/components/Cart/constants.ts` concentra los textos en español de nombres accesibles del botón de carrito y su cierre, estados vacíos global y de tienda, títulos/mensajes/acciones de las dos confirmaciones, etiquetas accesibles de `-`/`+`/`X`, alta rápida, etiqueta «Cantidad», «Agregar al carrito», «Continuar la compra» y anuncios de éxito/error; el módulo no contiene lógica ni JSX y el typecheck pasa.

## Provider y contexto

- [x] **T11. Crear `CartProviderContext` y el hook `useCart`.**
  **Depende de:** T1.
  **Cubre:** RF-7, RF-8, RF-9, RF-28, RF-29, RF-32.
  **Done when:** `src/app/shared/components/Cart/CartProviderContext.ts` define el contexto y su tipo con `carts`, `target`, `activeCart`, `isOpen`, contadores calculados y acciones `addItem`, `incrementItem`, `decrementItem`, `removeItem`, `removeCart`, `openCart` y `closeCart`; `src/app/shared/components/Cart/hooks/use-cart/use-cart.ts` consume el contexto y lanza un error claro si se usa fuera del provider; `use-cart.test.tsx` cubre consumo dentro del provider y el error fuera de él.

- [x] **T12. Implementar estado, persistencia y vencimiento en `CartProvider`.**
  **Depende de:** T2, T3, T4, T5.
  **Cubre:** RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17, RF-28.
  **Done when:** `src/app/shared/components/Cart/ui/CartProvider.tsx` acepta `currentShop: PublicShop | null` e hijos; hidrata con lectura perezosa de `readCartStorage` y parte de estado vacío si falla; persiste cada cambio de `carts` con `writeCartStorage` ignorando errores; programa un temporizador al próximo `min(updatedAt + CART_TTL_MS)` que poda con `pruneExpiredCarts(carts, Date.now())`, se reprograma al cambiar `carts` y se limpia al desmontar (y poda al volver a foco/visibilidad si se implementa); las acciones usan `Date.now()` y las operaciones puras, actualizan estado solo si hubo cambio y conservan el orden de los carritos; `CartProvider.test.tsx` cubre hidratación, persistencia, expiración con `vi.useFakeTimers`, poda al reprogramar y tolerancia a errores de almacenamiento.

- [x] **T13. Implementar objetivo de ruta, contadores y `?cart=open` en `CartProvider`.**
  **Depende de:** T6, T11, T12.
  **Cubre:** RF-7, RF-8, RF-9, RF-32, RF-40.
  **Done when:** `CartProvider` calcula `target` con la resolución de `cart-route-target` sobre la ruta actual; en modo global expone el contador `carts.length`; en modo tienda resuelve `sellerAccountId` desde `currentShop?.sellerAccountId` o, como respaldo mientras carga, desde un carrito guardado con `shopSlug` igual al segmento de la URL, y expone `activeCart` y el contador `getCartUnitCount(activeCart ?? vacío)` con 0 si no existe; con `target.mode === 'shop'` y `searchParams.get('cart') === 'open'` abre el sidebar; `closeCart()` elimina solo el parámetro `cart` con `setSearchParams(..., { replace: true })` conservando el resto; `CartProvider.test.tsx` cubre badge global, badge de tienda, 0 sin carrito, fallback por `shopSlug`, apertura por `?cart=open` y cierre sin perder otros parámetros.

- [x] **T14. Crear el helper de pruebas `render-with-cart`.**
  **Depende de:** T11, T12.
  **Cubre:** Requisitos no funcionales (soporte de pruebas de componentes con contexto).
  **Done when:** `src/test/render-with-cart.tsx` envuelve Testing Library con router en memoria y `CartProvider`, admite `currentShop` y ruta inicial configurables y permite precargar `localStorage` sin duplicar providers; el helper compila con TypeScript estricto y se usa en las pruebas de componentes que consumen el carrito.

## Header y chrome

- [x] **T15. Crear `CartButton` con icono, badge y apertura del sidebar.**
  **Depende de:** T10, T11, T13.
  **Cubre:** RF-1, RF-2, RF-3, RF-7, RF-8, RF-9, RF-29.
  **Done when:** `src/app/shared/components/Cart/ui/CartButton.tsx` renderiza un `<button type="button">` con área mínima de 44 px, patrón visual del botón de menú (`text-accent`, `bg-transparent`, hover `bg-accent/10`, foco visible), icono `ShoppingCart` de `lucide-react` con `aria-hidden="true"` y clase `size-7`, badge visible con el contador (incluido `0`) con `bg-accent`, `text-on-accent` y `aria-hidden="true"` en la esquina superior derecha, y `aria-label` en español con contexto y cantidad; al hacer clic llama `openCart()`; `CartButton.test.tsx` cubre icono, badge, conteos global/tienda/cero, etiqueta accesible y apertura.

- [x] **T16. Crear `CartTotals` con totales separados por moneda.**
  **Depende de:** T5, T10.
  **Cubre:** RF-34, RF-35, RF-44.
  **Done when:** `src/app/shared/components/Cart/ui/CartTotals.tsx` recibe los totales por moneda (o el carrito) y renderiza una fila por moneda con `formatPrice(total, currency)` conservando el orden de primera aparición, con textos y nombres accesibles en español, sin desbordar nombres largos; `CartTotals.test.tsx` cubre una moneda, varias monedas, importes con decimales y render accesible.

- [x] **T17. Crear `GlobalCartPreview` con enlace a la tienda y borrado confirmado.**
  **Depende de:** T10, T16.
  **Cubre:** RF-33, RF-34, RF-35, RF-36, RF-37, RF-40, RF-42, RF-44.
  **Done when:** `src/app/shared/components/Cart/ui/GlobalCartPreview.tsx` renderiza un `<li>` relativo con un `<Link>` principal a `buildShopPath(cart.shopSlug) + '?cart=open'` con `onClick={openCart}` que muestra `shopName`, `getCartUnitCount(cart)` y `CartTotals`; renderiza un botón `X` de `lucide-react` hermano del enlace, en la esquina superior derecha con `z-10`, área mínima de 44 px y `aria-label={`Eliminar carrito de ${shopName}`}`, que no navega y solicita la confirmación; los productos y totales de una tienda no se mezclan con otra; `GlobalCartPreview.test.tsx` cubre datos, enlace canónico con `?cart=open`, clic en preview, `X` sin navegación, `aria-label` y monedas mixtas.

- [x] **T18. Crear `GlobalCartList` con estado vacío y lista vertical de previews.**
  **Depende de:** T10, T17.
  **Cubre:** RF-33, RF-41, RF-42.
  **Done when:** `src/app/shared/components/Cart/ui/GlobalCartList.tsx` muestra el estado vacío en español configurado si no hay carritos vigentes; con carritos renderiza un `<ul role="list">` vertical con una `GlobalCartPreview` por carrito en el orden guardado, sin mezclar tiendas, y propaga las acciones de apertura y solicitud de eliminación; `GlobalCartList.test.tsx` cubre estado vacío, varias tiendas ordenadas y una preview por tienda.

- [x] **T19. Crear `ShopCartItem` con controles `-`/`+` y `X`.**
  **Depende de:** T10, T11, T13.
  **Cubre:** RF-44, RF-45, RF-46, RF-47, RF-48, RF-50, RF-51.
  **Done when:** `src/app/shared/components/Cart/ui/ShopCartItem.tsx` muestra nombre del producto, cantidad, `formatPrice(unitPrice, currency)` y `formatPrice(unitPrice * quantity, currency)`; renderiza botones `-` (`Minus`) y `+` (`Plus`) con `aria-label` en español, `-` deshabilitado con `quantity <= 1` y `+` deshabilitado con `stock !== null && (stock <= 0 || quantity >= stock)` y habilitado con `stock === null`; renderiza `X` en la esquina superior derecha con `aria-label` para quitar; `-`/`+` invocan solo `decrementItem`/`incrementItem` sin `fetch` ni llamadas API y `X` solicita confirmación sin eliminar directamente; `ShopCartItem.test.tsx` cubre precios, cantidades, estados deshabilitados, stock nulo y cero, y que no hay llamadas de red.

- [x] **T20. Crear `ShopCartList` con totales, estado vacío y botón «Continuar la compra».**
  **Depende de:** T16, T19.
  **Cubre:** RF-18, RF-35, RF-43, RF-54, RF-55, RF-56.
  **Done when:** `src/app/shared/components/Cart/ui/ShopCartList.tsx` busca el carrito del `sellerAccountId` activo y muestra el estado vacío en español si no existe o no tiene ítems; con ítems renderiza un `<ul>` de `ShopCartItem`; debajo muestra `CartTotals`; si hay al menos un ítem renderiza un `<button type="button">` de ancho completo (`w-full`, `min-h-11`, `rounded-xl`, `bg-accent`, `text-on-accent`, `font-display font-bold`) con el texto exacto «Continuar la compra», sin `onClick`, sin enlace, sin envío de formulario y sin `disabled`; pulsarlo no navega ni llama a APIs; `ShopCartList.test.tsx` cubre estado vacío, ítems, totales, presencia del botón solo con ítems, clases de acento y clic sin navegación ni `fetch`.

- [x] **T21. Crear `CartSidebar` con lista según modo, confirmaciones y suspensión.**
  **Depende de:** T8, T9, T18, T20.
  **Cubre:** RF-18, RF-29, RF-31, RF-37, RF-38, RF-39, RF-41, RF-43, RF-51, RF-52, RF-53, RF-56, RF-60.
  **Done when:** `src/app/shared/components/Cart/ui/CartSidebar.tsx` renderiza `LeftOverlaySidebar` con `side="right"`, `label="Carrito"`, `closeLabel="Cerrar carrito"`, `isOpen` y `onClose` conectados a `closeCart`; según `target.mode` muestra `GlobalCartList` o `ShopCartList`; mantiene `pendingRemoval` con `{ kind: 'cart', sellerAccountId, shopName }` o `{ kind: 'item', sellerAccountId, productId, productName }`; mientras hay confirmación pasa `isSuspended` al sidebar y renderiza `ConfirmDialog` como hermano en el árbol temático con textos en español; confirmar llama `removeCart` o `removeItem` y cierra el modal; cancelar/Escape/fondo conservan el carrito; incluye una región `aria-live="polite"` oculta para anuncios; `CartSidebar.test.tsx` cubre ambos modos, estados vacíos, confirmación/cancelación de carrito e ítem, descarte del carrito al quitar el último ítem y suspensión del sidebar.

- [x] **T22. Integrar `CartProvider`, `CartButton` y `CartSidebar` en `Layout` y ajustar header.**
  **Depende de:** T7, T10, T13, T15, T21.
  **Cubre:** RF-1, RF-4, RF-5, RF-6, RF-7, RF-8, RF-29, RF-30.
  **Done when:** `src/app/views/Layout/Layout.tsx` envuelve el contenedor temático y el `<Outlet />` con `<CartProvider currentShop={chrome.shop}>`, renderiza `CartButton` en el header y `CartSidebar` dentro del contenedor temático; la grilla del header usa `grid-cols-[minmax(0,1fr)_auto_auto]` con dos filas en móvil (marca `col-start-1 row-start-1`, carrito `col-start-2 row-start-1`, wrapper de `AccountSession` `col-start-3 row-start-1`, buscador `col-span-3 row-start-2`) y `sm:grid-cols-[auto_minmax(0,auto)_auto_minmax(0,1fr)]` en una fila (`AccountSession` `sm:col-start-1`, marca `sm:col-start-2`, carrito `sm:col-start-3`, buscador `sm:col-start-4 sm:col-span-1`); `Menu` en `GuestActions` y `SignedInActions` usa `size-7` y `AccountSession` conserva `LeftOverlaySidebar` sin `side` (izquierdo); `Layout.test.tsx` y `AccountSession.test.tsx` se actualizan y cubren icono siempre visible, posiciones, `Menu size-7`, sesión y ausencia de regresiones.

## Alta de productos

- [x] **T23. Implementar el hook `useAddToCart` con resolución de tienda y vendedor.**
  **Depende de:** T10, T13.
  **Cubre:** RF-19, RF-21, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27.
  **Done when:** `src/app/shared/components/Cart/hooks/use-add-to-cart/use-add-to-cart.ts` exporta `useAddToCart` con `addFromDetail({ publication, shop, quantity })`, `addFromCard({ product, shop })`, `isPending` y el error de la última operación; usa `useCart`, `getPublication` con `buildProductRef(product)` y `getPublicShopByAccount` existentes; con `shop` disponible arma `{ sellerAccountId: shop.sellerAccountId, shopSlug: buildShopSlug(shop), shopName: shop.name }` sin red; con `shop` nulo en tarjeta llama `getPublication` y luego `getPublicShopByAccount`, y en detalle llama `getPublicShopByAccount` con `publication.sellerAccountId`, rechazando sin modificar el carrito si devuelve `null`, falla o el vendedor no coincide; bloquea `stock === 0` y cantidades inválidas; ignora actualizaciones tras desmontar; `use-add-to-cart.test.tsx` cubre alta desde detalle y tarjeta en tienda sin red, resolución global con ambos clientes, errores sin mutación, stock 0, cantidad resultante limitada al stock e incremento de línea existente.

- [x] **T24. Añadir `QuickAddButton` y `shop` opcional en `ProductCard`.**
  **Depende de:** T14, T23.
  **Cubre:** RF-21, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27, RF-28.
  **Done when:** `src/app/shared/components/Cart/ui/QuickAddButton.tsx` renderiza un botón con icono de `lucide-react`, área mínima de 44 px, `aria-label={`Agregar ${product.name} al carrito`}`, foco visible, deshabilitado con `product.stock === 0` o `isPending`; al pulsar llama `addFromCard({ product, shop })`, evita la navegación del enlace de la tarjeta con `preventDefault`/`stopPropagation` y anuncia éxito o error en una región accesible sin alterar el catálogo; `ProductCard.tsx` acepta `shop?: PublicShop | null` (por defecto `null`), renderiza `QuickAddButton` con `relative z-20` por encima del `<Link>` `z-10` y propaga `shop`; `QuickAddButton.test.tsx` y `ProductCard.test.tsx` cubren alta de una unidad, bloqueo por stock 0, error accesible, `aria-label` y no navegación.

- [x] **T25. Propagar `shop` por la cadena del catálogo hasta `ProductCard`.**
  **Depende de:** T14, T24.
  **Cubre:** RF-21, RF-22, RF-28.
  **Done when:** `SellerShop.tsx` pasa `state.shop` a `CatalogResults`; `CatalogResults.tsx` acepta `shop?: PublicShop | null` y lo reenvía a `ProductGrid` y `ProductCategoryGroups`; `ProductCategoryGroups.tsx` lo reenvía a `ProductGrid`; `ProductGrid.tsx` lo reenvía a `ProductCard`; `Storefront.tsx` no pasa `shop` (queda `null`); las pruebas de `SellerShop`, `CatalogResults`, `ProductCategoryGroups`, `ProductGrid` y `Storefront` se actualizan con `render-with-cart` y fixtures con `shop`, verificando que en tienda la alta no usa red y en global se resuelve por APIs manteniendo búsqueda, paginación y agrupación sin regresiones.

- [x] **T26. Crear `AddToCartPanel` e integrarlo en el detalle de publicación.**
  **Depende de:** T14, T23.
  **Cubre:** RF-19, RF-20, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27, RF-28.
  **Done when:** `PublicationDetailContent.tsx` renderiza `AddToCartPanel` entre la línea de stock (`formatStockLabel`) y la sección de descripción sin alterar el resto; `src/app/shared/components/Cart/ui/AddToCartPanel.tsx` mantiene cantidad local (por defecto 1) con `<input type="number" inputMode="numeric" min="1">` y etiqueta accesible «Cantidad», `max={stock}` y normalización a `1..stock` cuando el stock no es nulo, y sin máximo cuando es nulo; con `stock === 0` deshabilita control y botón «Agregar al carrito» y muestra el estado sin stock; el botón tiene `aria-busy` mientras `isPending` y llama `addFromDetail({ publication, shop, quantity })`; usa el `shop` recibido sin red o lo resuelve con `getPublicShopByAccount` si es `null`; anuncia éxito/error en región accesible y no navega; `AddToCartPanel.test.tsx` y `PublicationDetailContent.test.tsx` cubren cantidad válida, stock 0, stock nulo, tope de stock, tienda resuelta y error sin mutación.

## Integración, accesibilidad y cierre

- [x] **T27. Agregar pruebas de integración y actualizar la regresión de vistas.**
  **Depende de:** T22, T25, T26.
  **Cubre:** RF-1, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-10, RF-11, RF-12, RF-15, RF-16, RF-18, RF-28, RF-29, RF-30, RF-31, RF-32, RF-38, RF-40, RF-52, RF-55, RF-60.
  **Done when:** las pruebas de integración con router en memoria y `CartProvider` cubren alta desde tarjeta global y de tienda y desde detalle, badge con cantidad de carritos en vistas globales, suma de unidades dentro de tienda y 0 sin carrito, clic en preview navega a `/shop/{shopSlug}?cart=open` y abre el sidebar, cerrar elimina solo `cart` con `replace`, persistencia al remontar, dos tiendas sin mezclarse, vencimiento con `vi.useFakeTimers` que retira el carrito de badge y sidebar, modal que suspende el sidebar y «Continuar la compra» sin navegación ni `fetch`; las pruebas existentes de `ProductCard`, `ProductGrid`, `ProductCategoryGroups`, `CatalogResults`, `PublicationDetailContent`, `ShopPublicationDetail`, `SellerShop`, `Storefront`, `Layout` y `AccountSession` quedan envueltas con `render-with-cart` y pasan sin regresiones de búsqueda, paginación, agrupación, tema, navegación ni sesión.

- [ ] **T28. Revisar accesibilidad, responsive, alcance y limpieza del corte.**
  **Depende de:** T27.
  **Cubre:** Requisitos no funcionales y RF-1 a RF-60 (revisión transversal).
  **Done when:** todos los controles con icono tienen nombre accesible en español, área de al menos 44 px, HTML semántico, foco visible y operación por teclado; los diálogos atrapan y restauran el foco correctamente; 320 px, tablet y escritorio no presentan desborde horizontal ni recortes con nombres largos y monedas mixtas; sidebar, modal y botón «Continuar la compra» heredan las variables del tema de tienda; no hay llamadas a endpoints nuevos, ni compra/reserva/pedido/pago, ni cambios en `document.title`, favicon, `src/styles.css`, `src/app/routes.tsx`, clientes API o manifiestos; no hay `eslint-disable` sin causa localizada ni dependencias nuevas; se aplicó `/clean-code-guard`.

- [x] **T29. Ejecutar la verificación completa del repositorio.**
  **Depende de:** T28.
  **Cubre:** RF-1 a RF-60.
  **Done when:** `npm run lint` pasa sin warnings; `npm test` pasa con pruebas, lint y build de producción; `npm run coverage` y `npm run coverage:check` alcanzan el mínimo de 90 % de líneas; `npm run build` compila; `npm run verify` finaliza correctamente.
