# Plan 010 — Checkout por WhatsApp, compras realizadas y pantalla compartida del pedido

Plan técnico para `client-web` en la rama `010/feat-whatsapp-checkout-orders`. Implementa `specs/010-whatsapp-checkout-orders/spec.md` sin modificar código en esta fase documental. Consume únicamente los contratos públicos de `fes-account-api`, `fes-catalog-api` y `fes-order-api` bajo `VITE_API_BASE_URL`; no habla con `fes-notifications-api`, no envía WhatsApp ni correo y no convierte monedas.

## Objetivo

Conectar el carrito por tienda con un checkout protegido que crea direcciones inline en la cuenta y pedidos en `fes-order-api`, incorporar «Compras realizadas» al menú y al listado `/compras`, y construir la pantalla compartida `/pedidos/:orderId` con detalle, totales por moneda, timeline de cuatro hitos, pills de estado con contraste fijo, flyer de exclusividad y acciones por rol basadas en `permissions`. El vendedor edita ítems en `PREPARING` con «Guardar cambios» y envía con confirmación previa; el comprador confirma recepción en `SHIPPED`. Las tres rutas nuevas exigen sesión y vuelven al destino mediante `/auth?return_to=<ruta>`.

## Arquitectura actual relevante

- SPA con React 19, TypeScript estricto, `react-router-dom` 7 y Tailwind CSS 4.
- `src/app/routes.tsx` declara `Layout` como ruta padre y vistas hijas; `Layout` mantiene header global, `AccountSession`, `CartProvider`, `CartSidebar`, búsqueda y `<Outlet />`.
- El carrito vive en `src/app/shared/lib/cart/` y `src/app/shared/components/Cart/`. El provider expone `carts`, `activeCart`, `addItem`, `incrementItem`, `decrementItem`, `removeItem`, `removeCart` y `closeCart`; `removeCart(sellerAccountId)` ya elimina solo el carrito de una tienda. `getCartTotalsByCurrency` calcula totales separados por moneda y `formatPrice` los formatea.
- `ShopCartContinueButton` hoy es un botón sin acción; `CartSidebar` lo muestra en el pie del carrito de una tienda con el carrito activo.
- `src/app/shared/api/account/` centraliza paths, DTOs, `account-http.ts` con CSRF y `credentials: 'include'`. `useAccountSession` consulta `GET /accounts/session` y expone `loading`, `anonymous`, `authenticated` y `unreachable`.
- `src/app/shared/lib/auth-return-url/` conserva `previous_url` (state o query) y resuelve retornos; `AccountSession` abre `/auth` con `previous_url`; el login manual vuelve a esa URL. Las rutas nuevas requieren el parámetro `return_to` que ya usa la spec 009 en registro y recuperación.
- `src/app/shared/api/catalog/get-publications/` ya consulta `GET /catalog/publication` con `sellerAccountId`, `name`, `page` y `size`; es la fuente pública para el buscador de productos del vendedor.
- `src/app/shared/components/ConfirmDialog/` ya es un diálogo accesible reutilizable; `LeftOverlaySidebar` suma `side`, y `ProductCard`/`CatalogResults` ya consumen `getPublications`.
- Reglas de arquitectura: vistas bajo `views/<ViewName>/`, APIs por dominio bajo `shared/api/<dominio>/`, componentes reutilizables bajo `shared/components/`, utilidades bajo `shared/lib/`, sin `fetch` ni paths en vistas, estilos por componente, español solo para textos de interfaz.

## Arquitectura propuesta

```text
src/app/
├── routes.tsx                                # + checkout/:sellerAccountId, compras, pedidos/:orderId
├── shared/
│   ├── api/
│   │   ├── account/
│   │   │   ├── constants.ts                  # + ACCOUNT_PATHS.addresses
│   │   │   ├── types.ts                      # + Address, CreateAddressRequest
│   │   │   ├── get-addresses/                # GET /accounts/addresses
│   │   │   └── post-address/                 # POST /accounts/addresses
│   │   ├── catalog/                          # existente, get-publications reutilizado por el selector
│   │   └── orders/
│   │       ├── constants.ts                  # paths, estados, roles, permisos y códigos
│   │       ├── types.ts                      # DTOs de pedidos, ítems, timeline, totales y permisos
│   │       ├── validators.ts                 # validación de respuestas de pedidos
│   │       ├── orders-http.ts                # fetch con cookies y CSRF + OrdersApiError
│   │       ├── get-purchases/                # GET /orders/purchases
│   │       ├── post-purchase/                # POST /orders/purchases
│   │       ├── get-order-detail/             # GET /orders/purchases/{orderId}
│   │       ├── post-receive-order/           # POST /orders/purchases/{orderId}/receive
│   │       ├── post-accept-order/            # POST /orders/sales/{orderId}/accept
│   │       ├── put-order-items/              # PUT /orders/sales/{orderId}/items
│   │       └── post-ship-order/              # POST /orders/sales/{orderId}/ship
│   ├── components/
│   │   ├── AccountSession/                   # + «Compras realizadas» solo autenticado
│   │   ├── Cart/                             # ContinueButton navega; conserva provider y operaciones
│   │   ├── ConfirmDialog/                    # reutilizado para confirmar envío
│   │   ├── CurrencyTotals/                   # totales por moneda reutilizables (carrito, checkout, listas, detalle)
│   │   ├── OrderStatusPill/                  # pill con paleta fija y contraste independiente del tema
│   │   └── RequireAuth/                      # guard de sesión con redirección y retorno
│   └── lib/
│       ├── auth-return-url/                  # + lectura de return_to y buildAuthRedirectPath
│       ├── cart/                             # existente
│       ├── csrf-token/                       # extraído de account para compartir con orders
│       ├── format-date-time/                 # fecha/hora local en español
│       └── order-error-messages/             # traducción de errores de pedidos a español
└── views/
    ├── Checkout/
    │   ├── Checkout.tsx
    │   ├── Checkout.test.tsx
    │   ├── constants.ts
    │   ├── lib/
    │   │   ├── checkout-validation/
    │   │   └── build-order-request/
    │   └── components/
    │       ├── CheckoutSummary.tsx
    │       ├── AddressSection.tsx
    │       ├── NewAddressForm.tsx
    │       └── DeliveryNotesField.tsx
    ├── Purchases/
    │   ├── Purchases.tsx
    │   ├── Purchases.test.tsx
    │   ├── constants.ts
    │   └── components/PurchaseCard.tsx
    └── OrderDetail/
        ├── OrderDetail.tsx
        ├── OrderDetail.test.tsx
        ├── constants.ts
        ├── hooks/
        │   ├── use-order-detail/
        │   └── use-order-editing/
        ├── lib/
        │   ├── order-items-draft/
        │   └── timeline-model/
        └── components/
            ├── OrderHeader.tsx
            ├── OrderSummarySection.tsx
            ├── OrderItemsEditor.tsx
            ├── OrderProductPicker.tsx
            ├── OrderTimeline.tsx
            ├── ExclusivityFlyer.tsx
            └── OrderActions.tsx
```

Responsabilidades:

| Área | Responsabilidad |
| --- | --- |
| `routes.tsx` | Registrar `/checkout/:sellerAccountId`, `/compras` y `/pedidos/:orderId` dentro de `Layout`, envueltas por `RequireAuth`. |
| `RequireAuth` | Consultar sesión, mostrar carga mientras resuelve, redirigir a `/auth?return_to=<ruta actual>` sin sesión y renderizar el hijo con sesión. |
| `views/Checkout` | Resumen del carrito de la tienda, direcciones guardadas o nueva inline, observaciones y creación de pedido; elimina solo el carrito de esa tienda. |
| `views/Purchases` | Listado `GET /orders/purchases` con mini detalle, totales por moneda, pill de estado, estados de carga/vacío/error y enlace al detalle. |
| `views/OrderDetail` | Detalle `GET /orders/purchases/{orderId}`, timeline, pill, flyer, acciones según `permissions`, edición de ítems en `PREPARING`, confirmación de envío y recepción. |
| `shared/api/account` | Único lugar con `GET/POST /accounts/addresses`, DTOs y validación de direcciones. |
| `shared/api/orders` | Único lugar con paths, DTOs, `fetch`, cookies, CSRF, validación y errores de pedidos. |
| `shared/api/catalog` | Reutilizado por el selector de productos del vendedor con `getPublications({ sellerAccountId, name, page, size })`. |
| `shared/components/CurrencyTotals` | Presentar totales separados por moneda con `formatPrice`; compartido por carrito, checkout, compras y detalle. |
| `shared/components/OrderStatusPill` | Mapear `PLACED`/`PREPARING`/`SHIPPED`/`RECEIVED` a etiqueta y clases fijas de alto contraste. |
| `shared/lib/order-items-draft` | Reglas puras de cantidades enteras ≥ 1, quitar sin dejar vacío, agregar sin duplicar, detectar cambios sin guardar y construir el payload `items`. |
| `shared/lib/order-error-messages` | Traducir 401/403/404/409, errores de red y errores generales a mensajes en español. |

## Rutas, acceso y retorno

- `/checkout/:sellerAccountId`: vista `Checkout` envuelta en `RequireAuth` dentro de `Layout`. Requiere sesión; sin sesión redirige a `/auth?return_to=/checkout/{sellerAccountId}`.
- `/compras`: vista `Purchases` envuelta en `RequireAuth` dentro de `Layout`. Sin sesión redirige a `/auth?return_to=/compras`.
- `/pedidos/:orderId`: vista `OrderDetail` envuelta en `RequireAuth` dentro de `Layout`. Sin sesión redirige a `/auth?return_to=/pedidos/{orderId}`.
- El `return_to` conserva la ruta y query actuales (`pathname + search`), codificados con `URLSearchParams`.
- `auth-return-url` suma:
  - `buildAuthRedirectPath(returnTo)`: devuelve `/auth?return_to=<encoded>` para el guard.
  - Lectura de `return_to` como alias de `previous_url` al resolver el destino en `/auth`, preservando `previous_url` en estado/query para los flujos existentes (header, registro, verificación, restablecimiento).
  - Al completar login manual, la vista `Auth` navega al destino resuelto (`return_to`/`previous_url`, fallback `/`), con navegación completa para refrescar sesión como en la spec 009.
- `RequireAuth` usa `useAccountSession`: mientras `loading` muestra estado de carga accesible; con `authenticated` renderiza el hijo; con `anonymous` navega con `<Navigate replace>` a `buildAuthRedirectPath`; con `unreachable` muestra error en español con reintento (se agrega `refresh`/`reload` no disruptivo al hook de sesión) sin perder la ruta original.
- El header `AccountSession` solo muestra «Compras realizadas» si `isAuthenticated`; el enlace es un `Link` a `/compras` que cierra el sidebar. Sin sesión no se renderiza el enlace ni la sección.

**Cubre:** RF-1 a RF-3, RF-21 a RF-25, RF-34 a RF-36.

## Contratos con `fes-account-api`

| Operación | Método y path | Cuerpo / respuesta esperada | Manejo en UI |
| --- | --- | --- | --- |
| Listar direcciones | `GET /accounts/addresses` | `Address[]` o `{ items: Address[] }`; cada `Address` con `id`, `label` nullable, `street`, `number`, `locality`, `postalCode`, `province` | Normaliza a `Address[]`; estados carga, error con reintento y vacío. |
| Crear dirección | `POST /accounts/addresses` | Cuerpo `{ street, number, locality, postalCode, province, label? }`; omite `label` vacío; respuesta con la dirección creada (`id` y campos) | Usa la dirección devuelta como snapshot de `deliveryAddress`; un error muestra mensaje en español y conserva el formulario. |

Configuración:

- Path en `ACCOUNT_PATHS.addresses = '/accounts/addresses'`.
- `get-addresses` usa `getApiBaseUrl()`, `credentials: 'include'` y valida la forma; un cuerpo inválido produce error de contrato.
- `post-address` reutiliza `postAccountJson` (CSRF existente, `credentials: 'include'`) y valida la dirección devuelta.
- `label` se recorta; si queda vacío se omite del cuerpo. `deliveryNotes` nunca forma parte de la dirección.
- Las direcciones creadas por el checkout reaparecen en aperturas posteriores porque el checkout siempre vuelve a consultar `GET /accounts/addresses` al montar.

**Cubre:** RF-7 a RF-13, Requisitos no funcionales de cookies/CSRF.

## Contratos con `fes-catalog-api`

- El selector de productos del vendedor reutiliza `getPublications({ sellerAccountId, name, page: 1, size: 12, signal })` de `shared/api/catalog/get-publications/`; no se crean endpoints ni clientes nuevos.
- `sellerAccountId` proviene del detalle del pedido (campo `sellerAccountId` devuelto por `fes-order-api`).
- `name` es el texto de búsqueda con debounce corto (por ejemplo 250 ms); se muestra precio con `formatPrice`, stock con `formatStockLabel`, y estados de carga, vacío y error con reintento.
- Los productos con `stock === 0` o ya presentes en el pedido no se pueden agregar; el precio se muestra como texto y nunca como campo editable.

**Cubre:** RF-69, RF-70, RF-62, Requisitos no funcionales de catálogo.

## Contratos con `fes-order-api`

Todos los clientes viven en `src/app/shared/api/orders/`, usan `getApiBaseUrl()`, `credentials: 'include'`, `Accept: application/json` y CSRF en métodos mutantes. Los DTOs y validadores se declaran en `constants.ts`, `types.ts` y `validators.ts`. `OrdersApiError` expone `status` y `code` para traducir errores.

### Tipos planificados

```ts
type OrderStatus = 'PLACED' | 'PREPARING' | 'SHIPPED' | 'RECEIVED';
type OrderActorRole = 'BUYER' | 'SELLER';
type OrderViewerRole = 'BUYER' | 'SELLER';
type OrderActionPermission = 'RECEIVE' | 'ACCEPT' | 'EDIT_ITEMS' | 'SHIP';

type OrderCurrencyTotal = { currency: string; total: number };

type OrderItem = {
  productId: string;
  name: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  stock: number | null;
};

type OrderTimelineEvent = {
  eventType: OrderStatus;
  occurredAt: string;
  actorRole: OrderActorRole;
};

type OrderAddressSnapshot = {
  label?: string;
  street: string;
  number: string;
  locality: string;
  postalCode: string;
  province: string;
};

type OrderSummary = {
  id: string;
  createdAt: string;
  shopName: string;
  items: OrderItem[];
  totalsByCurrency: OrderCurrencyTotal[];
  status: OrderStatus;
};

type OrderDetail = OrderSummary & {
  sellerAccountId: string;
  deliveryAddress: OrderAddressSnapshot;
  deliveryNotes: string | null;
  permissions: OrderActionPermission[];
  timeline: OrderTimelineEvent[];
  viewerRole: OrderViewerRole;
};

type CreateOrderRequest = {
  tenantId: string;
  items: { productId: string; quantity: number }[];
  deliveryAddress: OrderAddressSnapshot;
  deliveryNotes?: string;
};
```

Reglas de validación:

- `status` y `eventType` deben ser uno de los cuatro estados; `viewerRole` y `actorRole` deben ser `BUYER` o `SELLER`.
- `totalsByCurrency` es un arreglo de `{ currency no vacía, total finito >= 0 }`; `items` exige `productId`/`name`/`currency` no vacíos, `unitPrice` finito >= 0, `quantity` entero >= 1 y `stock` nulo o entero >= 0.
- `timeline` exige `occurredAt` parseable como fecha, `permissions` es un arreglo de acciones conocidas y `deliveryAddress` tiene los campos de dirección; `deliveryNotes` es cadena o `null`.
- Los identificadores exactos de `permissions` se concentran en `ORDERS_PERMISSIONS` (`RECEIVE`, `ACCEPT`, `EDIT_ITEMS`, `SHIP`) para reflejar el contrato público; la UI solo muestra acciones cuando el estado y el permiso coinciden.
- La lista acepta `OrderSummary[]` o `{ items: OrderSummary[] }` y se normaliza a arreglo.
- Las respuestas inválidas se convierten en error de contrato en español.

### Operaciones

| Operación | Método y path | Cuerpo / respuesta | Uso |
| --- | --- | --- | --- |
| Listar compras | `GET /orders/purchases` | Lista de `OrderSummary` | `/compras` con carga, vacío, error y reintento. |
| Crear pedido | `POST /orders/purchases` | `{ tenantId, items: [{ productId, quantity }], deliveryAddress, deliveryNotes? }`; respuesta con `id` del pedido | Checkout; `tenantId` es el `sellerAccountId` de la tienda del carrito; `deliveryNotes` solo se envía si hay texto; tras éxito navega a `/pedidos/{id}`. |
| Detalle de pedido | `GET /orders/purchases/{orderId}` | `OrderDetail` | Pantalla compartida; 404/403 se muestran como error sin acciones. |
| Recibir pedido | `POST /orders/purchases/{orderId}/receive` | Respuesta con detalle actualizado o vacía; si viene vacía, se recarga el detalle | Comprador en `SHIPPED` con permiso `RECEIVE`; actualiza a `RECEIVED`. |
| Aceptar pedido | `POST /orders/sales/{orderId}/accept` | Respuesta con detalle actualizado o vacía; si viene vacía, se recarga el detalle | Vendedor en `PLACED` con permiso `ACCEPT`; actualiza a `PREPARING`. |
| Guardar ítems | `PUT /orders/sales/{orderId}/items` | Cuerpo `{ items: [{ productId, quantity }] }`; respuesta con detalle actualizado incluyendo `items` y `totalsByCurrency` | Botón «Guardar cambios» en `PREPARING`; usa la respuesta para actualizar ítems y totales. |
| Enviar pedido | `POST /orders/sales/{orderId}/ship` | Respuesta con detalle actualizado o vacía; si viene vacía, se recarga el detalle | Botón «Enviar pedido» en `PREPARING` con permiso `SHIP`, previa confirmación; actualiza a `SHIPPED`. |

Tras cualquier mutación exitosa, el detalle visible se actualiza con estado, timeline, ítems y totales vigentes (respuesta o recarga si la respuesta no trae el detalle completo). Un fallo conserva el estado y los datos visibles para reintentar.

**Cubre:** RF-14 a RF-20, RF-26 a RF-30, RF-37 a RF-43, RF-53 a RF-77.

## Checkout

Flujo y estado:

1. **Acceso y carrito**: `Checkout` lee `sellerAccountId` de la ruta, busca en `useCart().carts` el carrito de esa tienda y muestra `CheckoutSummary` con productos, cantidades y totales por moneda (`getCartTotalsByCurrency` y `CurrencyTotals`). Si no hay carrito o está vacío, muestra estado vacío en español y no permite crear el pedido.
2. **Direcciones guardadas**: al montar consulta `getAddresses`; muestra radio/lista de direcciones con etiqueta o resumen legible. Inicialmente no hay dirección seleccionada; al elegir una se marca como `deliveryAddress`. Si la consulta falla, muestra error con reintento; si está vacía, invita a cargar una nueva.
3. **Dirección nueva inline**: opción «Cargar dirección nueva» que muestra el formulario en la misma pantalla con `label` opcional, `street`, `number`, `locality`, `postalCode` y `province`. Todos los campos salvo `label` son obligatorios; la validación en `checkout-validation` recorta valores, informa campos faltantes en español, usa `aria-invalid`/`aria-describedby` y bloquea el envío.
4. **Observaciones**: campo opcional `deliveryNotes` en español; se recorta y solo se envía al pedido si queda texto, nunca a `POST /accounts/addresses`.
5. **Envío**: botón «Enviar a WhatsApp» deshabilitado con estado en curso (`aria-busy`) mientras hay una operación. Secuencia:
   - Valida dirección (guardada seleccionada o nueva completa).
   - Si hay dirección nueva y no fue creada aún, llama `POST /accounts/addresses` con `label?` y los campos; guarda la dirección devuelta en el estado del checkout como snapshot para evitar duplicarla en reintentos.
   - Llama `POST /orders/purchases` con `tenantId: sellerAccountId`, `items` del carrito reducidos a `{ productId, quantity }`, `deliveryAddress` snapshot y `deliveryNotes` si existe.
   - Al éxito: llama `removeCart(sellerAccountId)` del contexto del carrito (solo esa tienda; los demás carritos quedan intactos), cierra el sidebar si corresponde y navega a `/pedidos/{orderId}`.
   - Si falla la dirección o el pedido: muestra error en español con `role="alert"`, conserva dirección, observaciones y dirección creada para reintentar sin recrearla.
6. **Monedas mixtas**: el resumen muestra `CurrencyTotals`; no se convierte ni se bloquea; se envía un solo `POST /orders/purchases` con todos los ítems y el pedido expone `totalsByCurrency`.

`build-order-request` arma el payload puro y testeable; `checkout-validation` concentra validación y mensajes de campos faltantes.

**Cubre:** RF-1 a RF-20.

## Compras realizadas y menú

- `AccountSession` añade la sección/enlace «Compras realizadas» solo en el bloque `isAuthenticated`, con icono de `lucide-react` e `onClick={closeSidebar}`; los invitados no ven el enlace. El enlace navega a `/compras`.
- `Purchases` consume `getPurchases` con estados de carga, vacío y error con reintento; usa `AbortController` al desmontar o recargar.
- Cada `PurchaseCard` muestra número de pedido, fecha/hora local en español (`format-date-time`), tienda, resumen de ítems (nombre y cantidad), `CurrencyTotals` con `totalsByCurrency` y `OrderStatusPill`; toda la tarjeta/enlace navega a `/pedidos/{orderId}`.
- La lista se usa igual con monedas mixtas: `CurrencyTotals` renderiza una línea por moneda.

**Cubre:** RF-21 a RF-33.

## Pantalla compartida del pedido

`OrderDetail` carga `GET /orders/purchases/{orderId}` con estados de carga y error sin acciones (404/403/red). Con detalle:

- **Cabecera**: número de pedido (`id`), fecha y hora local, tienda, pill de estado.
- **Ítems**: nombre, cantidad, precio unitario y total de línea con `formatPrice`; precios siempre de solo lectura. Totales del pedido con `CurrencyTotals` usando `totalsByCurrency`.
- **Dirección y observaciones**: dirección de entrega formateada y observaciones solo si `deliveryNotes` tiene texto.
- **Timeline**: `OrderTimeline` muestra siempre los cuatro hitos en orden `PLACED` («Pedido realizado»), `PREPARING` («En preparación»), `SHIPPED` («Enviado») y `RECEIVED` («Recibido»), para ambos roles. Cada hito alcanzado se resuelve desde `timeline` por `eventType` y muestra `occurredAt` formateado y actor traducido (`BUYER` → «Comprador», `SELLER` → «Vendedor»); los no alcanzados se muestran atenuados y sin fecha/actor.
- **Flyer de exclusividad**: `ExclusivityFlyer` se renderiza como banner encima del bloque de acciones, con icono `Lock` o `Info` de `lucide-react` (`aria-hidden`), sin `<img>` ni recursos externos. Texto fijo según `viewerRole`: comprador → «Solo el vendedor puede realizar esta acción»; vendedor → «Solo el comprador puede confirmar la recepción».
- **Permisos y acciones**: `OrderActions` combina estado y `permissions`:
  - Comprador: «Recibí el pedido» solo si `status === 'SHIPPED'` y `permissions` incluye `RECEIVE`; llama `postReceiveOrder`, muestra estado en curso, evita duplicados y actualiza el detalle.
  - Vendedor en `PLACED`: «Aceptar pedido» si `permissions` incluye `ACCEPT`; llama `postAcceptOrder` y actualiza a `PREPARING`.
  - Vendedor en `PREPARING`: edición de ítems si `permissions` incluye `EDIT_ITEMS`; acciones «Guardar cambios» y «Enviar pedido» si corresponde.
  - Sin acciones de vendedor en `SHIPPED`/`RECEIVED` ni de comprador en `PLACED`/`PREPARING`/`RECEIVED`, incluso si `permissions` trae acciones extra.
- **Edición en `PREPARING`** (`use-order-editing` + `order-items-draft`):
  - Mantiene un borrador local de ítems clonado del detalle y un booleano `hasUnsavedChanges` comparando `productId` + `quantity` contra los ítems guardados.
  - Cantidades enteras ≥ 1 mediante controles `-`/`+` e input numérico validado; valores inválidos muestran error en español y bloquean guardar.
  - Quitar un ítem solo se permite si quedan al menos dos en el borrador; quitar el último está deshabilitado y el pedido nunca queda vacío.
  - «Agregar productos» abre `OrderProductPicker` con búsqueda por `name` sobre `getPublications` usando el `sellerAccountId` del pedido; muestra nombre, precio y stock; deshabilita sin stock y productos ya presentes para impedir duplicados; al seleccionar agrega una línea nueva con cantidad 1 (la UI no ofrece una segunda línea del mismo `productId`; la cantidad se ajusta luego en el editor).
  - «Guardar cambios» es un botón separado; deshabilitado si no hay cambios, si hay errores de validación o si hay una operación en curso. Al pulsar llama `putOrderItems` con `{ items: [{ productId, quantity }] }` y aplica la respuesta actualizando detalle, totales y borrador (limpiando `hasUnsavedChanges`).
  - «Enviar pedido» se muestra en `PREPARING` con permiso `SHIP`; se deshabilita si hay cambios sin guardar o validación pendiente. Al pulsar abre `ConfirmDialog` («¿Enviar el pedido?» con confirmar/cancelar); cancelar conserva `PREPARING` y los cambios; confirmar llama `postShipOrder` y actualiza a `SHIPPED`.
- **Errores y concurrencia**: cualquier acción deshabilita su botón y muestra estado en curso; si falla, muestra mensaje en español y conserva el estado visible para reintentar. `AbortController` cancela consultas al desmontar.

**Cubre:** RF-34 a RF-78.

## Pills de estado y flyer

- `OrderStatusPill` concentra etiqueta y clases fijas, sin variables de tema:
  - `PLACED`: «Pedido realizado», celeste `bg-[#bae6fd] text-[#082f49]`.
  - `PREPARING`: «En preparación», amarillo `bg-[#fde68a] text-[#422006]`.
  - `SHIPPED`: «Enviado», verde `bg-[#15803d] text-white`.
  - `RECEIVED`: «Recibido», negro `bg-black text-white`.
- La paleta usa hex literales para no heredar el tema de la tienda; todas las combinaciones superan 4.5:1 de contraste (celeste/amarillo con texto oscuro y verde/negro con texto blanco).
- `ExclusivityFlyer` usa un `<aside>`/`<div role="note">` con icono `Lock` o `Info`, fondo y borde fijos accesibles, texto fijo por `viewerRole` y sin imágenes; se ubica antes de `OrderActions`.

**Cubre:** RF-45 a RF-52, Requisitos no funcionales de contraste y sin imágenes externas.

## Estilos, accesibilidad y experiencia

- Todo el texto visible y accesible en español; se conserva el lenguaje visual del storefront y el tema de tienda cuando existe.
- Estilos con utilidades Tailwind en los dueños; el flyer, pill, timeline y formularios mantienen encapsulación y no se agregan selectores a `src/styles.css`.
- Formularios con `<label>` asociado, `role="alert"` o `aria-live` para errores y estados, foco visible, botones `type="button"`/`type="submit"`, áreas mínimas de 44 px y navegación por teclado.
- Responsive desde 320 px: resumen de checkout, dirección, lista de ítems, timeline y flyer se apilan sin desbordar; textos largos usan `min-w-0` y `break-words`.
- `ConfirmDialog` reutilizado para confirmar envío; conserva foco inicial, Escape, trampa de foco y restauración.
- Se reutilizan `formatPrice` y `formatStockLabel`; se agrega `format-date-time` con `Intl.DateTimeFormat('es', { dateStyle: 'short', timeStyle: 'short' })` y zona local.
- No se agregan dependencias: `lucide-react` ya provee iconos como `Lock`, `Info`, `Package`, `ShoppingBag`, `Plus`, `Minus`, `X` y `Search`.

## Estrategia de archivos y tests

| Nivel | Archivos previstos | Qué verifica |
| --- | --- | --- |
| Utilidades | `csrf-token` extraído, `auth-return-url`, `format-date-time`, `order-items-draft`, `checkout-validation`, `build-order-request`, `order-error-messages` | Return `return_to`/`previous_url`, escape de URL; fecha local; cantidades enteras ≥ 1, quitar sin vaciar, no duplicar, dirty flag y payload; validación de dirección y notas; traducción de errores. |
| API account | `get-addresses`, `post-address` | URL, método, credenciales, CSRF, `label` omitido si vacío, normalización de lista, validación de respuesta y errores. |
| API orders | `get-purchases`, `post-purchase`, `get-order-detail`, `post-receive-order`, `post-accept-order`, `put-order-items`, `post-ship-order`, `orders-http`, `validators` | URLs y métodos exactos, `credentials: 'include'`, CSRF en mutaciones, payload de creación/edición, validación de estados, `permissions`, `timeline`, `totalsByCurrency`, respuestas inválidas y `OrdersApiError`. |
| Componentes compartidos | `RequireAuth`, `CurrencyTotals`, `OrderStatusPill`, `AccountSession`, `ShopCartContinueButton` | Redirección sin sesión con `return_to` y vuelta; totales por moneda; etiquetas y clases fijas de pills; «Compras realizadas» ausente/presente; botón continúa navegando a `/checkout/{sellerAccountId}` sin crear pedido. |
| Checkout | `Checkout.test.tsx`, componentes y libs | Estado vacío sin carrito; carga de direcciones y error; selección guardada; dirección nueva inline con `label` opcional, guardado con `POST /accounts/addresses`, omisión de `label` vacío, dirección guardada aparece al reabrir; observaciones solo en `deliveryNotes`; bloqueo de campos faltantes; doble envío; éxito elimina solo el carrito de la tienda y navega; fallo conserva datos y no recrea dirección ya creada; monedas mixtas. |
| Compras | `Purchases.test.tsx`, `PurchaseCard.test.tsx` | Carga, vacío, error con reintento, mini detalle, totales por moneda, pill, navegación a `/pedidos/{orderId}`. |
| Detalle | `OrderDetail.test.tsx`, `OrderTimeline.test.tsx`, `OrderItemsEditor.test.tsx`, `OrderProductPicker.test.tsx`, `ExclusivityFlyer.test.tsx`, `OrderActions.test.tsx`, `use-order-editing.test.tsx` | Carga y error sin acciones; cabecera, ítems, dirección, observaciones, totales por moneda; timeline de cuatro hitos alcanzados/pendientes para ambos roles; flyer por rol sin imágenes; acciones por estado + `permissions`; recepción, aceptación, edición con cantidades enteras, quitar no último, no duplicar, no editar precio, buscador de catálogo con precio/stock, guardar cambios y actualización de totales, envío con confirmación y bloqueo por cambios sin guardar; errores y envíos duplicados. |
| Integración | `routes.test.tsx`, `Layout` y tests de navegación | Rutas protegidas redirigen con `return_to`, login vuelve al destino; menú sin sesión no muestra compras; retorno al pedido/checkout/compras; creación navega a `/pedidos/{orderId}`; no se rompen carrito, sesión ni tema. |
| Regresión | Tests existentes de `Cart`, `AccountSession`, `Auth`, `Storefront`, `SellerShop`, `ProductCard` | Actualizar expectativas de «Continuar la compra» (deja de ser inerte), `CartTotals` si se reemplaza por `CurrencyTotals`, `useAccountSession` con `refresh`, y menú de cuenta. |

- Cobertura mínima exigida: 90 % de líneas (`npm run coverage:check`).
- Tests con `AbortController`/fetch mockeado para carga, cancelación y error; no se llama a `fes-notifications-api` ni se usa `window.open`/WhatsApp.
- Comandos de cierre previstos: `npm test` y `npm run verify`.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| `fes-order-api` aún no expone `totalsByCurrency` y `permissions` como lista. | El cliente y los validadores se implementan contra el contrato planificado; la matriz de tipos centraliza nombres y acciones; cualquier ajuste de contrato queda localizado en `shared/api/orders/types.ts`/`constants.ts`. |
| Reintento tras crear dirección nueva duplica direcciones. | El checkout guarda el snapshot devuelto por `POST /accounts/addresses` y no vuelve a crear la dirección si el pedido falla; test de reintento. |
| El login manual existente vuelve por `previous_url` y las rutas nuevas usan `return_to`. | `auth-return-url` acepta ambos parámetros y el guard conserva `return_to`; tests de regresión de los flujos de la spec 009 y de las tres rutas protegidas. |
| `permissions` o `viewerRole` inesperados muestran acciones incorrectas. | La UI exige coincidencia de estado y permiso y usa `viewerRole` validado; acciones extra se ignoran; tests de cada combinación. |
| Cambios sin guardar se pierden al enviar o al salir. | `hasUnsavedChanges` deshabilita «Enviar pedido»; guardar aplica la respuesta y limpia dirty; confirmación de envío conserva el estado al cancelar. |
| El selector de productos agrega duplicados o precios editables. | `order-items-draft` deduplica por `productId`, deshabilita productos ya presentes y el precio se renderiza como texto; tests de reglas puras y UI. |
| Pills heredan el tema de tienda y pierden contraste. | Paleta hex literal en `OrderStatusPill` sin variables de tema y prueba de clases/etiquetas; revisión manual de contraste. |
| Carrito de otra tienda se elimina tras crear pedido. | Solo se llama `removeCart(sellerAccountId)` del carrito del pedido; test con dos tiendas verificando que la otra permanece. |
| Textos largos, varias monedas o timeline desbordan en 320 px. | `min-w-0`, `break-words`, listas apilables y `CurrencyTotals` por moneda; revisión manual y tests de render con datos largos. |
| Regresiones en carrito/tests existentes por botón «Continuar la compra» y `CartTotals`. | Actualización explícita de tests de `Cart`, `Layout` y `ShopCartContinueButton`; `CurrencyTotals` mantiene el formato y los textos existentes. |

## Verificación

- `npm test` (unitarios, lint, typecheck y build de producción).
- `npm run coverage` y `npm run coverage:check` (mínimo 90 % de líneas).
- `npm run verify` como cierre completo.
- Comprobación manual en 320 px, tablet y escritorio:
  - «Continuar la compra» navega a `/checkout/{sellerAccountId}`; sin sesión redirige a `/auth?return_to=...` y vuelve; checkout con direcciones guardadas, nueva inline persistida, observaciones y estado vacío; creación de pedido elimina solo ese carrito y navega al detalle; fallo conserva datos; monedas mixtas sin conversión.
  - Menú sin sesión no muestra «Compras realizadas»; con sesión navega a `/compras`; listado con mini detalle, totales por moneda, pill, vacío y error; `/compras` protegido con retorno.
  - `/pedidos/{orderId}` protegido con retorno; detalle completo, timeline de cuatro hitos con fechas/horas/actores y pendientes atenuados para ambos roles; pills con colores y contraste acordados; flyer por rol con icono y sin imagen; acciones según estado y `permissions`; recepción, aceptación, edición, buscador de catálogo, guardar cambios con totales actualizados y envío con confirmación y bloqueo por cambios sin guardar.
  - Accesibilidad: teclado, foco visible, etiquetas, anuncios de error/estado y áreas de 44 px.
  - Alcance: sin llamadas a `notifications-api`, sin WhatsApp real, sin conversión de monedas, sin gestión de direcciones fuera del checkout y sin pantallas de panel.

## Fuera de alcance

- Implementar o modificar `fes-account-api`, `fes-order-api`, `fes-catalog-api`, `fes-notifications-api`, `fes-panel-api`, `fes-panel-web`, `fes-payment-api`, `fes-analytics-api` ni `fes-infra`.
- Enviar WhatsApp o correos reales; el envío pertenece a `fes-notifications-api` según `shop_specs`.
- Sincronizar `fes-order-api` para totales por moneda; solo se consume el contrato esperado.
- Convertir monedas o bloquear checkouts con monedas mixtas.
- Editar precios, administrar direcciones fuera del checkout, implementar «Ventas realizadas» o pantallas del panel.
- Rediseñar el lenguaje visual, cambiar el título de la pestaña o el favicon, o sincronizar carrito/compras entre dispositivos o pestañas.

## Matriz de cobertura RF

| RF | Cobertura técnica |
| --- | --- |
| RF-1 | `ShopCartContinueButton` navega con `Link`/`useNavigate` a `/checkout/{sellerAccountId}` usando el carrito activo de la tienda. |
| RF-2 | `RequireAuth` redirige `/checkout/:sellerAccountId` sin sesión a `/auth?return_to=/checkout/{sellerAccountId}`. |
| RF-3 | `auth-return-url` lee `return_to` y `Auth` vuelve al destino tras login. |
| RF-4 | `Checkout` y `CheckoutSummary` muestran productos, cantidades y totales del carrito de `sellerAccountId`. |
| RF-5 | `CheckoutSummary` usa `getCartTotalsByCurrency` y `CurrencyTotals`; no hay conversión. |
| RF-6 | `Checkout` sin carrito vigente de esa tienda muestra estado vacío sin botón de envío. |
| RF-7 | `get-addresses` consulta `GET /accounts/addresses` y `AddressSection` lista las direcciones. |
| RF-8 | Selección de dirección en `AddressSection` actualiza `deliveryAddress`. |
| RF-9 | `NewAddressForm` presenta `label`, `street`, `number`, `locality`, `postalCode` y `province`. |
| RF-10 | `AddressSection` alterna dirección guardada y nueva inline sin navegar. |
| RF-11 | `post-address` crea la dirección con `label` opcional y el checkout usa el snapshot devuelto. |
| RF-12 | Las direcciones se recargan con `getAddresses` al montar el checkout y la creada queda en la cuenta. |
| RF-13 | `DeliveryNotesField` captura observaciones; `build-order-request` las manda solo a `deliveryNotes` del pedido. |
| RF-14 | `post-purchase` envía `POST /orders/purchases` con `tenantId`, `items` `{ productId, quantity }`, `deliveryAddress` y `deliveryNotes?`. |
| RF-15 | `build-order-request` envía todos los ítems en un solo pedido; el DTO expone `totalsByCurrency`. |
| RF-16 | `checkout-validation` bloquea envío sin dirección válida y muestra campos faltantes en español. |
| RF-17 | Estado `isSubmitting` deshabilita el botón y evita llamadas duplicadas mientras crea el pedido. |
| RF-18 | Tras éxito el checkout llama `removeCart(sellerAccountId)` solo de esa tienda. |
| RF-19 | Tras éxito `Checkout` navega a `/pedidos/{orderId}` con el `id` de la respuesta. |
| RF-20 | Error de dirección o pedido muestra mensaje en español y conserva formulario, dirección creada y observaciones. |
| RF-21 | `AccountSession` renderiza «Compras realizadas» solo dentro de `isAuthenticated`. |
| RF-22 | Enlace «Compras realizadas» aparece en el menú lateral con sesión iniciada. |
| RF-23 | El enlace navega a `/compras` y cierra el sidebar. |
| RF-24 | `RequireAuth` redirige `/compras` sin sesión a `/auth?return_to=/compras`. |
| RF-25 | `Auth` vuelve a `/compras` tras completar login. |
| RF-26 | `Purchases` consume `getPurchases` de `GET /orders/purchases`. |
| RF-27 | `PurchaseCard` muestra número, fecha, tienda, resumen de ítems y totales con moneda. |
| RF-28 | `PurchaseCard` usa `CurrencyTotals` con `totalsByCurrency` del resumen. |
| RF-29 | `PurchaseCard` renderiza `OrderStatusPill` con etiqueta y color del estado. |
| RF-30 | `PurchaseCard` enlaza/navega a `/pedidos/{orderId}`. |
| RF-31 | `Purchases` muestra estado vacío en español sin compras. |
| RF-32 | `Purchases` muestra estado de carga durante la consulta. |
| RF-33 | `Purchases` muestra error en español con reintento si falla la consulta. |
| RF-34 | `routes.tsx` registra `/pedidos/:orderId` con `OrderDetail` dentro de `Layout`. |
| RF-35 | `RequireAuth` redirige sin sesión a `/auth?return_to=/pedidos/{orderId}`. |
| RF-36 | `Auth` vuelve a `/pedidos/{orderId}` tras completar login. |
| RF-37 | `get-order-detail` consulta `GET /orders/purchases/{orderId}`. |
| RF-38 | `OrderHeader` y `OrderSummarySection` muestran número, fecha/hora, ítems con cantidades y totales. |
| RF-39 | El detalle usa `CurrencyTotals` con `totalsByCurrency`. |
| RF-40 | `OrderSummarySection` muestra dirección de entrega y `deliveryNotes` solo si existe. |
| RF-41 | `ORDERS_STATUS` define `PLACED`, `PREPARING`, `SHIPPED` y `RECEIVED`; validadores y UI los reconocen. |
| RF-42 | `OrderTimeline` resuelve los cuatro hitos desde `timeline: [{ eventType, occurredAt, actorRole }]`. |
| RF-43 | `OrderTimeline` muestra fecha/hora y actor en hitos alcanzados y atenúa los pendientes. |
| RF-44 | `OrderTimeline` renderiza siempre los cuatro hitos sin filtrar por rol. |
| RF-45 | `OrderStatusPill` muestra «Pedido realizado» con celeste para `PLACED`. |
| RF-46 | `OrderStatusPill` muestra «En preparación» con amarillo para `PREPARING`. |
| RF-47 | `OrderStatusPill` muestra «Enviado» con verde para `SHIPPED`. |
| RF-48 | `OrderStatusPill` muestra «Recibido» con negro para `RECEIVED`. |
| RF-49 | `OrderStatusPill` usa hex literales sin variables de tema con contraste >= 4.5:1. |
| RF-50 | `ExclusivityFlyer` se muestra sobre las acciones con icono `Lock`/`Info` y sin imagen externa. |
| RF-51 | `ExclusivityFlyer` usa «Solo el vendedor puede realizar esta acción» cuando `viewerRole === 'BUYER'`. |
| RF-52 | `ExclusivityFlyer` usa «Solo el comprador puede confirmar la recepción» cuando `viewerRole === 'SELLER'`. |
| RF-53 | `OrderActions` habilita acciones según `permissions` validado del detalle. |
| RF-54 | `OrderActions` muestra «Recibí el pedido» en `SHIPPED` con permiso `RECEIVE`. |
| RF-55 | `post-receive-order` llama `POST /orders/purchases/{orderId}/receive` y actualiza a `RECEIVED`. |
| RF-56 | `OrderActions` muestra «Aceptar pedido» en `PLACED` con permiso `ACCEPT`. |
| RF-57 | `post-accept-order` llama `POST /orders/sales/{orderId}/accept` y actualiza a `PREPARING`. |
| RF-58 | `OrderItemsEditor` permite editar cantidades, agregar y quitar ítems en `PREPARING` con permiso `EDIT_ITEMS`. |
| RF-59 | `order-items-draft` y la validación de inputs exigen enteros >= 1. |
| RF-60 | `order-items-draft` bloquea quitar si queda un solo ítem y nunca deja `items` vacío. |
| RF-61 | `order-items-draft` y `OrderProductPicker` deduplican por `productId`. |
| RF-62 | Los precios se muestran como texto en `OrderItemsEditor` y el payload de edición no los incluye. |
| RF-63 | `OrderActions` renderiza botón separado «Guardar cambios» en `PREPARING` con permiso `EDIT_ITEMS`. |
| RF-64 | `put-order-items` envía `PUT /orders/sales/{orderId}/items` con `{ items }` y aplica `items`/`totalsByCurrency` de la respuesta. |
| RF-65 | `OrderActions` muestra «Enviar pedido» en `PREPARING` con permiso `SHIP`. |
| RF-66 | `OrderActions` abre `ConfirmDialog` antes de `post-ship-order`. |
| RF-67 | `hasUnsavedChanges` deshabilita «Enviar pedido» hasta guardar cambios. |
| RF-68 | `post-ship-order` llama `POST /orders/sales/{orderId}/ship` tras confirmar y actualiza a `SHIPPED`. |
| RF-69 | `OrderProductPicker` consulta `getPublications` con `sellerAccountId` + `name` y muestra precio y stock. |
| RF-70 | Al seleccionar, `order-items-draft` agrega una línea con cantidad entera >= 1, rechaza duplicados y no edita el precio. |
| RF-71 | `OrderActions` oculta acciones de vendedor en `SHIPPED`/`RECEIVED`. |
| RF-72 | `OrderActions` oculta acciones de comprador en `PLACED`/`PREPARING`/`RECEIVED`. |
| RF-73 | `OrderDetail` ante 404/403/red muestra error en español sin acciones. |
| RF-74 | `OrderDetail` muestra estado de carga mientras `get-order-detail` resuelve. |
| RF-75 | `order-error-messages` y vistas muestran error en español y conservan estado/datos al fallar una acción. |
| RF-76 | Estado de operación en curso deshabilita acciones y evita envíos duplicados. |
| RF-77 | Tras acción exitosa se aplica detalle actualizado o se recarga `get-order-detail` con estado, timeline, ítems y totales. |
| RF-78 | La UI solo llama a `account-api`, `catalog-api` y `order-api`; no hay llamadas ni a `notifications-api` ni a WhatsApp/correo. |
