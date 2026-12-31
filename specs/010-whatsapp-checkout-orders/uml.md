# UML 010 — Checkout por WhatsApp, compras realizadas y pantalla compartida del pedido

Diagramas alineados con `specs/010-whatsapp-checkout-orders/plan.md` y `tasks.md` para `client-web`. La SPA usa `VITE_API_BASE_URL` para todas las llamadas; las de cuenta y pedidos usan `credentials: 'include'` con las cookies de sesión y el token CSRF (`XSRF-TOKEN` → `X-XSRF-TOKEN`) en métodos mutantes. El catálogo del buscador del vendedor usa la API pública existente con `credentials: 'omit'`. El navegador no envía WhatsApp ni correo real.

## Estructura de rutas, vistas y dependencias

```mermaid
flowchart TB
  Router["src/app/routes.tsx<br/>Layout"] --> Layout["views/Layout/Layout.tsx<br/>chrome + theme + CartProvider"]
  Router --> Checkout["views/Checkout/Checkout.tsx<br/>/checkout/:sellerAccountId"]
  Router --> Purchases["views/Purchases/Purchases.tsx<br/>/compras"]
  Router --> OrderDetail["views/OrderDetail/OrderDetail.tsx<br/>/pedidos/:orderId"]

  Checkout --> RequireAuth["shared/components/RequireAuth"]
  Purchases --> RequireAuth
  OrderDetail --> RequireAuth
  RequireAuth --> SessionHook["AccountSession/hooks/useAccountSession<br/>GET /accounts/session"]
  RequireAuth --> ReturnUrl["shared/lib/auth-return-url<br/>/auth?return_to=..."]
  ReturnUrl --> Auth["views/Auth/Auth.tsx"]

  Layout --> AccountSession["shared/components/AccountSession<br/>Compras realizadas solo autenticado"]
  Layout --> Cart["shared/components/Cart<br/>ShopCartContinueButton → /checkout/:sellerAccountId"]
  AccountSession --> ReturnUrl
  Cart --> Checkout

  Checkout --> CartCtx["CartProvider<br/>carts · removeCart(sellerAccountId)"]
  Checkout --> CurrencyTotals["shared/components/CurrencyTotals"]
  Checkout --> CheckoutLib["views/Checkout/lib<br/>checkout-validation · build-order-request"]
  Checkout --> AccountApi["shared/api/account<br/>get-addresses · post-address"]
  Checkout --> OrdersApi["shared/api/orders<br/>get-purchases · post-purchase · get-order-detail<br/>receive · accept · put-items · ship"]
  Checkout --> OrdersToast["shared/lib/order-error-messages"]

  Purchases --> CurrencyTotals
  Purchases --> Pill["shared/components/OrderStatusPill"]
  Purchases --> OrdersApi
  Purchases --> DateFmt["shared/lib/format-date-time"]
  Purchases --> OrdersToast

  OrderDetail --> CurrencyTotals
  OrderDetail --> Pill
  OrderDetail --> DateFmt
  OrderDetail --> ConfirmDialog["shared/components/ConfirmDialog"]
  OrderDetail --> Flyer["ExclusivityFlyer<br/>rol comprador/vendedor"]
  OrderDetail --> Timeline["OrderTimeline<br/>4 hitos"]
  OrderDetail --> Draft["views/OrderDetail/lib/order-items-draft"]
  OrderDetail --> Picker["OrderProductPicker"]
  OrderDetail --> OrdersApi
  OrderDetail --> OrdersToast
  Picker --> CatalogApi["shared/api/catalog/get-publications<br/>sellerAccountId + name"]
  Picker --> StockFmt["shared/lib/format-stock-label"]

  AccountApi --> AccountSvc["fes-account-api<br/>/accounts/addresses"]
  OrdersApi --> OrderSvc["fes-order-api<br/>/orders/purchases · /orders/sales"]
  CatalogApi --> CatalogSvc["fes-catalog-api<br/>/catalog/publication"]
  OrdersApi --> Csrf["shared/lib/csrf-token<br/>cookies de sesión + XSRF-TOKEN"]
  AccountApi --> Csrf
  OrderSvc -. "notificación la envía fes-notifications-api<br/>WhatsApp o email según shop_specs" .-> Notif["fes-notifications-api<br/>fuera de client-web"]
```

## Flujo principal de acceso, checkout y creación del pedido

```mermaid
sequenceDiagram
  actor U as Comprador
  participant C as Cart / ShopCartContinueButton
  participant R as Rutas + RequireAuth
  participant A as Auth (/auth)
  participant V as Checkout (/checkout/:sellerAccountId)
  participant CA as account-api
  participant OA as order-api
  participant L as localStorage carrito

  U->>C: clic «Continuar la compra»
  C->>R: navega a /checkout/{sellerAccountId}
  R->>R: consulta GET /accounts/session (credentials include)
  alt sin sesión
    R-->>U: redirige a /auth?return_to=/checkout/{sellerAccountId}
    U->>A: inicia sesión manual
    A->>CA: POST /accounts/login { email, password } (CSRF + cookies)
    CA-->>A: 200 sesión por cookie
    A-->>U: vuelve a /checkout/{sellerAccountId}
  else con sesión
    R-->>V: renderiza Checkout
  end

  V->>L: lee carrito de sellerAccountId desde CartProvider
  alt sin carrito o vacío
    V-->>U: estado vacío sin crear pedido
  else con carrito
    V->>CA: GET /accounts/addresses (credentials include)
    alt direcciones cargadas
      CA-->>V: Address[]
      V-->>U: lista de direcciones guardadas + totales por moneda
    else error
      CA-->>V: error
      V-->>U: error en español con reintento
    end

    U->>V: elige dirección guardada o completa dirección nueva inline
    U->>V: observaciones opcionales (solo pedido)
    U->>V: clic «Enviar a WhatsApp»
    V->>V: valida dirección; bloquea campos faltantes en español

    alt dirección nueva
      V->>CA: POST /accounts/addresses { label?, street, number, locality, postalCode, province } (CSRF)
      alt creada
        CA-->>V: Address creada
        V->>V: guarda snapshot para reintentos
      else error
        CA-->>V: error
        V-->>U: error y conserva formulario
      end
    end

    V->>OA: POST /orders/purchases { tenantId, items: [{ productId, quantity }], deliveryAddress, deliveryNotes? } (CSRF + cookies)
    alt pedido creado
      OA-->>V: { id } (pedido único con totales por moneda en el detalle)
      V->>L: removeCart(sellerAccountId) solo esa tienda
      V-->>U: navega a /pedidos/{orderId}
    else error
      OA-->>V: error
      V-->>U: error en español; conserva dirección, observaciones y dirección creada
    end
  end

  Note over OA,Notif: El envío real de WhatsApp o correo pertenece a fes-notifications-api<br/>según el método de contacto configurado en shop_specs
```

## Pantalla compartida: detalle, edición del vendedor y recepción del comprador

```mermaid
sequenceDiagram
  actor U as Usuario (comprador o vendedor)
  participant R as RequireAuth + OrderDetail (/pedidos/:orderId)
  participant OA as order-api
  participant CAT as catalog-api
  participant V as OrderActions / Editores

  U->>R: abre /pedidos/{orderId}
  R->>OA: GET /accounts/session (si no hay sesión redirige a /auth?return_to=/pedidos/{orderId})
  alt sin sesión
    R-->>U: /auth?return_to=/pedidos/{orderId} → vuelve tras login
  else con sesión
    R->>OA: GET /orders/purchases/{orderId} (credentials include)
    alt no existe o no autorizado
      OA-->>R: 404/403
      R-->>U: error en español sin acciones
    else detalle
      OA-->>R: OrderDetail { status, items, totalsByCurrency, deliveryAddress, deliveryNotes, permissions, timeline, viewerRole, ... }
      R-->>U: cabecera + pill + ítems + totales por moneda + dirección + observaciones + timeline 4 hitos + flyer
      R->>R: muestra flyer según viewerRole y acciones según estado + permissions
    end
  end

  alt Comprador en SHIPPED con permiso RECEIVE
    U->>V: clic «Recibí el pedido»
    V->>OA: POST /orders/purchases/{orderId}/receive (CSRF)
    alt éxito
      OA-->>V: detalle actualizado o vacío
      V->>OA: GET /orders/purchases/{orderId} si la respuesta no trae detalle
      V-->>U: estado RECEIVED, timeline actualizado, sin acciones
    else error
      OA-->>V: error
      V-->>U: error y conserva estado visible para reintentar
    end
  else Vendedor en PLACED con permiso ACCEPT
    U->>V: clic «Aceptar pedido»
    V->>OA: POST /orders/sales/{orderId}/accept (CSRF)
    OA-->>V: detalle PREPARING o vacío
    V-->>U: estado PREPARING con edición y «Enviar pedido»
  else Vendedor en PREPARING con permiso EDIT_ITEMS / SHIP
    U->>V: edita cantidades enteras >= 1, agrega o quita productos
    opt buscar y agregar producto
      U->>V: busca por nombre
      V->>CAT: GET /catalog/publication?sellerAccountId=...&name=...&page=1&size=12
      CAT-->>V: publicaciones con precio, moneda y stock
      V-->>U: resultados; sin stock o ya presente deshabilitado; precio no editable
    end
    U->>V: clic «Guardar cambios»
    V->>OA: PUT /orders/sales/{orderId}/items { items: [{ productId, quantity }] } (CSRF)
    OA-->>V: detalle actualizado con items y totalsByCurrency
    V-->>U: actualiza ítems, totales y limpia cambios sin guardar
    U->>V: clic «Enviar pedido» (deshabilitado si hay cambios sin guardar)
    V-->>U: ConfirmDialog ¿Enviar el pedido?
    alt confirma
      V->>OA: POST /orders/sales/{orderId}/ship (CSRF)
      OA-->>V: detalle SHIPPED o vacío
      V-->>U: estado SHIPPED y timeline actualizado
    else cancela
      V-->>U: conserva PREPARING y cambios
    end
  end
```

## Contratos HTTP resumidos

| Operación | Método | Path | Cuerpo / parámetros | Respuestas clave |
| --- | --- | --- | --- | --- |
| Listar direcciones | GET | `/accounts/addresses` | — (`credentials: include`) | `Address[]` o `{ items: Address[] }` |
| Crear dirección | POST | `/accounts/addresses` | `{ street, number, locality, postalCode, province, label? }` + CSRF | `Address` creada |
| Listar compras | GET | `/orders/purchases` | — (`credentials: include`) | `OrderSummary[]` o `{ items: OrderSummary[] }` |
| Crear pedido | POST | `/orders/purchases` | `{ tenantId, items: [{ productId, quantity }], deliveryAddress, deliveryNotes? }` + CSRF | Pedido creado con `id` |
| Detalle de pedido | GET | `/orders/purchases/{orderId}` | — (`credentials: include`) | `OrderDetail` |
| Recibir pedido | POST | `/orders/purchases/{orderId}/receive` | — + CSRF | Detalle actualizado o vacío |
| Aceptar pedido | POST | `/orders/sales/{orderId}/accept` | — + CSRF | Detalle actualizado o vacío |
| Guardar ítems | PUT | `/orders/sales/{orderId}/items` | `{ items: [{ productId, quantity }] }` + CSRF | Detalle actualizado con `items` y `totalsByCurrency` |
| Enviar pedido | POST | `/orders/sales/{orderId}/ship` | — + CSRF | Detalle actualizado o vacío |
| Buscar publicaciones del vendedor | GET | `/catalog/publication` | `sellerAccountId`, `name`, `page`, `size` (`credentials: omit`) | `{ items: Publication[], page, size, totalItems, totalPages }` |
| Sesión | GET | `/accounts/session` | — (`credentials: include`) | `{ authenticated: false }` o `{ authenticated: true, id, email, name }` |

## Formas JSON clave planificadas

```json
{
  "status": "PREPARING",
  "items": [
    {
      "productId": "product-1",
      "name": "Zapatillas urbanas",
      "unitPrice": 45999.5,
      "currency": "ARS",
      "quantity": 2,
      "stock": 3
    }
  ],
  "totalsByCurrency": [
    { "currency": "ARS", "total": 91999 },
    { "currency": "USD", "total": 20 }
  ],
  "deliveryAddress": {
    "label": "Casa",
    "street": "Av. Siempre Viva",
    "number": "742",
    "locality": "Springfield",
    "postalCode": "1234",
    "province": "Buenos Aires"
  },
  "deliveryNotes": "Entregar por la tarde",
  "permissions": ["ACCEPT", "EDIT_ITEMS", "SHIP", "RECEIVE"],
  "timeline": [
    { "eventType": "PLACED", "occurredAt": "2026-12-31T14:00:00Z", "actorRole": "BUYER" },
    { "eventType": "PREPARING", "occurredAt": "2026-12-31T15:00:00Z", "actorRole": "SELLER" }
  ],
  "viewerRole": "SELLER"
}
```

## Reglas de presentación y seguridad

- `OrderStatusPill` usa etiquetas en español y paleta fija sin variables de tema: `PLACED` celeste, `PREPARING` amarillo, `SHIPPED` verde y `RECEIVED` negro; contraste de texto >= 4.5:1.
- `OrderTimeline` muestra siempre los cuatro hitos `PLACED`, `PREPARING`, `SHIPPED` y `RECEIVED` para ambos roles; los alcanzados muestran `occurredAt` local y actor, los pendientes quedan atenuados.
- `ExclusivityFlyer` se ubica sobre las acciones con icono de candado o información, sin imágenes externas; el texto fijo depende de `viewerRole`.
- Las rutas `/checkout/:sellerAccountId`, `/compras` y `/pedidos/:orderId` están dentro de `Layout` y protegidas por `RequireAuth`; sin sesión redirigen a `/auth?return_to=<ruta original>` y regresan tras iniciar sesión.
- «Compras realizadas» solo se renderiza en el menú lateral con sesión iniciada.
- Tras crear el pedido solo se elimina el carrito de la tienda del pedido; los carritos de otras tiendas permanecen en `localStorage`.
- Las acciones de pedido se muestran por intersección de estado y `permissions`; los precios nunca son editables y las cantidades son enteras >= 1.
- No se llama a `fes-notifications-api` ni se envía WhatsApp o correo desde el navegador; el envío real lo hace `fes-notifications-api` según `shop_specs`.
