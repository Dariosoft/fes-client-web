# Tasks 010 — Checkout por WhatsApp, compras realizadas y pantalla compartida del pedido

Plan de tareas paso a paso derivado de `specs/010-whatsapp-checkout-orders/spec.md` y `specs/010-whatsapp-checkout-orders/plan.md`. Todas las tareas quedan pendientes hasta la implementación.

## Contratos y utilidades base

- [x] **T1.** Extender `shared/lib/auth-return-url/` con `buildAuthRedirectPath`, lectura de `return_to` en estado/query y resolución del destino de retorno, preservando `previous_url`.
  **RF:** RF-2, RF-3, RF-24, RF-25, RF-35, RF-36
  **Done when:** los tests cubren `/auth?return_to=/checkout/x`, `/auth?return_to=/compras`, `/auth?return_to=/pedidos/1`, codificación con query, prioridad de retorno y regresión de `previous_url` de la spec 009.

- [x] **T2.** Extraer `getCsrfToken` y nombres de cookie/header a `shared/lib/csrf-token/` y actualizar los imports y tests de `shared/api/account/` para compartirlo con el dominio de pedidos.
  **RF:** Requisitos no funcionales de CSRF; base para RF-11, RF-14, RF-55, RF-57, RF-64, RF-68
  **Done when:** account y orders usan la misma utilidad de CSRF, no hay imports cruzados entre dominios de API y los tests existentes de CSRF y login siguen en verde.

- [x] **T3.** Implementar y probar `shared/lib/format-date-time/` con fecha y hora local en español.
  **RF:** RF-27, RF-38, RF-43
  **Done when:** los tests verifican fechas válidas en español, conversión a zona local y rechazo o fallback de fechas inválidas.

- [x] **T4.** Extender `shared/api/account/constants.ts`, `types.ts` e implementar `get-addresses/` para `GET /accounts/addresses`.
  **RF:** RF-7, RF-12
  **Done when:** los tests verifican URL, `credentials: 'include'`, normalización de `Address[]` y `{ items }`, validación de campos de dirección y errores de red/HTTP.

- [x] **T5.** Implementar y probar `shared/api/account/post-address/` para `POST /accounts/addresses` con CSRF, `label` opcional y validación de la dirección devuelta.
  **RF:** RF-11, RF-12
  **Done when:** los tests verifican URL, método, credenciales, CSRF, omisión de `label` vacío, cuerpo con `street`/`number`/`locality`/`postalCode`/`province`, respuesta creada y errores.

- [x] **T6.** Crear `shared/api/orders/` con `constants.ts`, `types.ts`, `validators.ts` y `orders-http.ts` para estados, roles, permisos, ítems, timeline, totales por moneda y errores.
  **RF:** RF-14, RF-15, RF-38, RF-39, RF-41, RF-42, RF-53, RF-77
  **Done when:** los validadores aceptan DTOs válidos y rechazan estados, roles, cantidades, totales, timeline, permissions o direcciones inválidas; los tests cubren listas como arreglo y `{ items }`.

- [x] **T7.** Implementar y probar `get-purchases/` con `GET /orders/purchases`.
  **RF:** RF-26, RF-27, RF-28, RF-33
  **Done when:** los tests verifican URL, credenciales, normalización de lista, validación de resúmenes y propagación de errores.

- [x] **T8.** Implementar y probar `post-purchase/` con `POST /orders/purchases`, CSRF y cuerpo `{ tenantId, items, deliveryAddress, deliveryNotes? }`.
  **RF:** RF-14, RF-15, RF-16, RF-19, RF-20
  **Done when:** los tests verifican URL, método, credenciales, CSRF, omisión de `deliveryNotes` vacío, lectura del `id` creado y errores.

- [x] **T9.** Implementar y probar `get-order-detail/` con `GET /orders/purchases/{orderId}`.
  **RF:** RF-37, RF-38, RF-39, RF-40, RF-41, RF-42, RF-53, RF-73
  **Done when:** los tests verifican `orderId` codificado, credenciales, validación de `permissions`, `timeline`, `totalsByCurrency`, `viewerRole`, dirección y errores 404/403.

- [x] **T10.** Implementar y probar clientes de mutación `post-receive-order/`, `post-accept-order/`, `put-order-items/` y `post-ship-order/`.
  **RF:** RF-55, RF-57, RF-64, RF-68
  **Done when:** cada test verifica método, path exacto, CSRF, credenciales, cuerpo de `PUT items`, respuesta de detalle actualizado o vacía y errores.

- [x] **T11.** Implementar y probar `shared/lib/order-error-messages/` para traducir 401, 403, 404, 409, red y errores generales a español.
  **RF:** RF-20, RF-33, RF-73, RF-75
  **Done when:** cada caso tiene un mensaje en español verificable sin detalles técnicos y las vistas pueden reutilizarlo.

## Componentes compartidos y navegación

- [x] **T12.** Implementar `shared/components/CurrencyTotals/` reutilizando `formatPrice` y migrar `CartTotals` del carrito para compartir el componente.
  **RF:** RF-4, RF-5, RF-28, RF-39
  **Done when:** carrito, checkout, compras y detalle pueden mostrar una línea por moneda; los tests existentes de totales del carrito siguen en verde.

- [x] **T13.** Implementar y probar `shared/components/OrderStatusPill/` con etiquetas y paleta fija de alto contraste para `PLACED`, `PREPARING`, `SHIPPED` y `RECEIVED`.
  **RF:** RF-29, RF-45, RF-46, RF-47, RF-48, RF-49
  **Done when:** los tests verifican cada etiqueta y clase hex literal sin variables de tema, y la revisión confirma contraste >= 4.5:1.

- [x] **T14.** Implementar `shared/components/RequireAuth/` con estados de sesión y redirección a `/auth?return_to=<ruta>`; agregar `refresh` no disruptivo a `useAccountSession`.
  **RF:** RF-2, RF-3, RF-24, RF-25, RF-35, RF-36
  **Done when:** los tests cubren carga, sesión autenticada, redirección anónima con ruta y query conservadas, reintento en sesión inalcanzable y vuelta al destino.

- [x] **T15.** Actualizar `ShopCartContinueButton` y `CartSidebar` para navegar a `/checkout/{sellerAccountId}` del carrito activo y actualizar tests del carrito.
  **RF:** RF-1
  **Done when:** pulsar «Continuar la compra» navega al checkout de la tienda correcta y los tests ya no esperan un botón inerte.

- [x] **T16.** Añadir «Compras realizadas» al menú lateral de `AccountSession` solo con sesión iniciada, enlazando a `/compras` y cerrando el sidebar.
  **RF:** RF-21, RF-22, RF-23
  **Done when:** los tests verifican ausencia del enlace en invitado, presencia y navegación en autenticado, y preservación de sesión, logout y avisos existentes.

## Checkout

- [x] **T17.** Implementar y probar `views/Checkout/lib/checkout-validation/` y `build-order-request/` con validación de dirección, `label` opcional, observaciones y armado del payload.
  **RF:** RF-5, RF-9, RF-11, RF-13, RF-14, RF-15, RF-16
  **Done when:** los tests cubren dirección guardada, dirección nueva incompleta con mensajes en español, `label` vacío omitido, `deliveryNotes` solo en pedido, ítems `{ productId, quantity }` y monedas mixtas.

- [x] **T18.** Implementar y probar componentes de checkout: `CheckoutSummary`, `AddressSection`, `NewAddressForm` y `DeliveryNotesField`.
  **RF:** RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-10, RF-13
  **Done when:** los tests cubren resumen con totales por moneda, estado vacío, lista de direcciones con carga/error/vacío, selección guardada, formulario inline etiquetado y campo de observaciones opcional.

- [x] **T19.** Implementar y probar `Checkout.tsx` con carga de direcciones, creación de dirección nueva, creación de pedido, reintento sin duplicar dirección, limpieza de solo el carrito de la tienda y navegación al detalle.
  **RF:** RF-1 a RF-20
  **Done when:** los tests cubren flujo exitoso, fallo de dirección, fallo de pedido con datos y dirección creada conservados, doble envío bloqueado, monedas mixtas en un solo pedido y `removeCart` solo de la tienda del pedido.

## Compras realizadas

- [x] **T20.** Implementar y probar `views/Purchases/` y `PurchaseCard` con listado `GET /orders/purchases`, mini detalle, totales por moneda, pill, enlace al detalle y estados de carga, vacío y error con reintento.
  **RF:** RF-26 a RF-33
  **Done when:** los tests cubren cada estado, monedas mixtas, datos de pedido/tienda/ítems y navegación a `/pedidos/{orderId}`.

## Pantalla compartida del pedido

- [x] **T21.** Implementar y probar `views/OrderDetail/lib/order-items-draft/` con cantidades enteras >= 1, quitar sin dejar vacío, agregar sin duplicar, detección de cambios sin guardar y payload de ítems.
  **RF:** RF-58, RF-59, RF-60, RF-61, RF-62, RF-70
  **Done when:** los tests cubren cantidad 1, cero, decimal y negativa, quitar con dos y con un ítem, deduplicación, `hasUnsavedChanges` y payload sin precios.

- [x] **T22.** Implementar y probar `views/OrderDetail/lib/timeline-model/` y componentes `OrderTimeline`, `ExclusivityFlyer` y `OrderStatusPill` integrada.
  **RF:** RF-42, RF-43, RF-44, RF-50, RF-51, RF-52
  **Done when:** los tests verifican cuatro hitos siempre visibles, fechas/horas/actores en alcanzados, atenuación de pendientes, textos del flyer por `viewerRole` y ausencia de imágenes externas.

- [x] **T23.** Implementar y probar `OrderHeader`, `OrderSummarySection` y el hook `use-order-detail` con carga, error sin acciones, refresco y cancelación.
  **RF:** RF-37, RF-38, RF-39, RF-40, RF-41, RF-73, RF-74
  **Done when:** los tests cubren detalle completo con totales por moneda, dirección y observaciones opcionales, estado de carga y 404/403/red sin acciones.

- [x] **T24.** Implementar y probar `use-order-editing` y `OrderItemsEditor` con edición de cantidades, quitar, agregar y botón «Guardar cambios» que llama `PUT /orders/sales/{orderId}/items` y aplica totales de la respuesta.
  **RF:** RF-58, RF-59, RF-60, RF-61, RF-62, RF-63, RF-64, RF-67
  **Done when:** los tests cubren validación de cantidades, imposibilidad de vaciar el pedido, precio de solo lectura, `hasUnsavedChanges`, guardado deshabilitado sin cambios o con error, actualización de ítems/totales desde la respuesta y fallo con estado conservado.

- [x] **T25.** Implementar y probar `OrderProductPicker` con búsqueda debounced sobre `getPublications({ sellerAccountId, name, page, size })` mostrando precio y stock.
  **RF:** RF-62, RF-69, RF-70
  **Done when:** los tests verifican consulta con `sellerAccountId` y `name`, estados carga/vacío/error con reintento, precio y stock, bloqueo de sin stock y de productos ya presentes, y agregado sin duplicar.

- [x] **T26.** Implementar y probar `OrderActions` con acciones según estado y `permissions`, confirmación de envío con `ConfirmDialog`, recepción, aceptación, envío y bloqueo por cambios sin guardar.
  **RF:** RF-49, RF-53, RF-54, RF-55, RF-56, RF-57, RF-65, RF-66, RF-67, RF-68, RF-71, RF-72, RF-75, RF-76, RF-77
  **Done when:** los tests cubren cada combinación de rol/estado/permisos, ausencia de acciones no permitidas en `SHIPPED`/`RECEIVED`/`PLACED`/`PREPARING`/`RECEIVED`, confirmación cancelada y confirmada, envío deshabilitado con cambios sin guardar, bloqueo de dobles envíos, errores accesibles y actualización del detalle.

- [x] **T27.** Integrar `OrderDetail.tsx` con cabecera, resumen, editor, timeline, flyer y acciones, y cubrir el flujo completo de la pantalla.
  **RF:** RF-34 a RF-78
  **Done when:** los tests de integración de la vista cubren comprador y vendedor, timeline, monedas mixtas, edición/guardado/envío con confirmación, recepción, estados de carga/error y ausencia de envíos reales.

## Integración SPA, accesibilidad y cierre

- [x] **T28.** Registrar `/checkout/:sellerAccountId`, `/compras` y `/pedidos/:orderId` en `src/app/routes.tsx` con `RequireAuth` dentro de `Layout` y cubrir la integración de retorno tras login desde las tres rutas.
  **RF:** RF-1, RF-2, RF-3, RF-21 a RF-25, RF-34, RF-35, RF-36
  **Done when:** los tests de rutas verifican renderizado con sesión, redirección con `return_to` sin sesión, vuelta al destino tras autenticarse y chrome global persistente.

- [x] **T29.** Actualizar y cubrir con tests de integración la navegación de extremo a extremo: carrito a checkout, creación a `/pedidos/{orderId}`, menú a `/compras`, tarjeta de compra al detalle y limpieza de solo el carrito de la tienda.
  **RF:** RF-1, RF-18, RF-19, RF-21 a RF-23, RF-30
  **Done when:** los tests con router y estado de carrito verifican los enlaces y que los carritos de otras tiendas permanecen tras crear el pedido.

- [x] **T30.** Revisar y ajustar accesibilidad, foco, teclado, áreas de 44 px y responsive desde 320 px en checkout, compras, detalle, timeline, flyer y picker.
  **RF:** Requisitos no funcionales; RF-6, RF-11, RF-16, RF-31, RF-42, RF-49, RF-50, RF-74
  **Done when:** la revisión y los tests básicos confirman formularios etiquetados, errores anunciados, foco visible, navegación completa por teclado y ausencia de desbordes horizontales.

- [x] **T31.** Ejecutar `npm test` y `npm run verify` y corregir fallos de lint, tipos, cobertura o build.
  **RF:** RF-1 a RF-78
  **Done when:** `npm test` y `npm run verify` pasan con cobertura de líneas igual o superior al 90 % y sin advertencias de lint.

- [ ] **T32.** Realizar demostración manual completa en móvil y escritorio del checkout, rutas protegidas, menú, compras realizadas, detalle compartido, timeline, pills, flyer, edición/envío del vendedor y recepción del comprador.
  **RF:** RF-1 a RF-78
  **Done when:** se documenta que cada flujo, mensaje, color y retorno coincide con la spec, sin llamadas a `notifications-api` ni WhatsApp real y sin conversión de monedas.
