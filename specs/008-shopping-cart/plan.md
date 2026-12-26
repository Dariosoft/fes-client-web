# Plan 008 — Carrito de compras multi-tienda en el storefront

Plan técnico para `client-web` en la rama `008/feat-shopping-cart`. Implementa `specs/008-shopping-cart/spec.md` sin modificar `spec.md`, sin cambiar manifiestos ni agregar dependencias. Consume únicamente las lecturas públicas existentes de `fes-catalog-api` (`/catalog/...`) y `fes-account-api` (`/accounts/...`) ya usadas por el storefront. No modifica `fes-catalog-api`, `fes-account-api`, `fes-order-api`, `fes-payment-api`, `fes-panel-api`, `fes-panel-web` ni `fes-infra`. No implementa compra, reserva de stock, pedidos, pagos ni eventos.

## Objetivo técnico

Implementar en el navegador un carrito de compras multi-tienda persistido en `localStorage`, con un carrito independiente por tienda (`sellerAccountId`), vencimiento deslizante de 2 horas desde `updatedAt`, icono de carrito con contador siempre visible en el header y un sidebar que se desliza desde la derecha reutilizando `LeftOverlaySidebar`. En vistas globales el sidebar lista una preview compacta por tienda con acceso a `/shop/{shopSlug}?cart=open` y borrado confirmado; dentro de una tienda lista los ítems, permite ajustar cantidades con `-`/`+` sin llamar al backend respetando el stock configurado (stock nulo = ilimitado), permite quitar productos con confirmación y muestra un botón «Continuar la compra» de ancho completo con el color de acento de la tienda, sin acción en este corte. El alta se hace desde el detalle de publicación con selección de cantidad y desde una acción rápida en las tarjetas del catálogo, siempre en el carrito del vendedor del producto.

## Decisiones de arquitectura

| Decisión | Motivo | Regla aplicada / RF |
| --- | --- | --- |
| El dominio del carrito (tipos, constantes de TTL/almacenamiento, validación, operaciones puras, totales por moneda y poda de vencidos) vive en `shared/lib/cart/` sin React ni acceso a APIs externas. | Las reglas de negocio son reutilizadas por el provider, los componentes y las pruebas directas; se prueban aisladas de la UI y de `localStorage`. | `struct-shared-layer`, `fcomp-single-responsibility`, `test-shared-utilities`; RF-10 a RF-18, RF-23 a RF-27, RF-35 |
| El almacenamiento en `localStorage` se encapsula en `shared/lib/cart/storage.ts`, con clave versionada, validación estricta y tolerancia a errores de lectura/escritura. | Evita que datos corruptos o un entorno sin almacenamiento rompan el storefront; los componentes no conocen el formato persistido. | `bound-interface-contracts`, `fcomp-single-responsibility`; RF-12, RF-13, RF-17 |
| Un `CartProvider` en `src/app/shared/components/Cart/` encapsula estado, persistencia, poda por TTL, objetivo de ruta (global/tienda), apertura del sidebar y acciones; expone un hook `useCart`. | El carrito es estado de chrome global compartido entre `Layout`, catálogo, detalle y sidebar; un único dueño evita estado duplicado. | `fstate-feature-scoped-stores`, `fstate-lift-minimally`, `bound-minimize-shared-state`; RF-7 a RF-9, RF-28 a RF-32, RF-38, RF-52 |
| `Layout` envuelve su contenido con `CartProvider currentShop={chrome.shop}` y renderiza `CartButton` en el header y `CartSidebar` dentro del contenedor temático. | El provider conoce la tienda activa resuelta por `ShopScope` y los componentes heredan las variables CSS del tema de tienda (incluido `--color-accent`). | `struct-shared-layer`, `bound-interface-contracts`; RF-2, RF-3, RF-7, RF-8, RF-54 |
| El provider determina el modo por ruta con `matchPath`: global en `/` y `/publication/:productRef`; tienda en `/shop/:shopSlug` y `/shop/:shopSlug/publication/:productRef`. En modo tienda resuelve `sellerAccountId` desde `chrome.shop` y, mientras carga, desde un carrito guardado cuyo `shopSlug` coincida con el de la URL. | El badge y el sidebar cambian de semántica según la vista; la tienda resuelta por `ShopScope` es la fuente canónica. | `bound-feature-scoped-routing`, `fstate-server-state-separation`; RF-7, RF-8, RF-9, RF-29, RF-43 |
| El parámetro `?cart=open` se atiende en el provider: abre el sidebar en rutas de tienda y, al cerrarlo, se elimina solo ese parámetro con `replace` conservando el resto. | Cumple la navegación desde la preview global y permite cerrar el sidebar sin reabrirlo en el siguiente render. | `bound-feature-scoped-routing`, `nav-hierarchy`; RF-32, RF-40 |
| La persistencia usa una clave `fes-client-web:cart:v1` con forma `{ version: 1, carts: ShopCart[] }`; cada `ShopCart` se identifica por `sellerAccountId` y guarda `shopSlug`, `shopName`, `items` y `updatedAt`. | Mantiene carritos simultáneos por tienda y el contrato de datos acordado sin acoplar la UI al formato interno. | `bound-interface-contracts`, `struct-shared-layer`; RF-10, RF-11, RF-13 |
| Las operaciones son puras y devuelven el siguiente estado más un indicador de cambio: `addCartItem`, `incrementCartItem`, `decrementCartItem`, `removeCartItem`, `removeCart`, `pruneExpiredCarts`. Solo las ediciones efectivas actualizan `updatedAt`. | Centraliza TTL deslizante, topes de stock, prevención de duplicados y descarte de carrito vacío; evita escrituras innecesarias. | `fcomp-single-responsibility`, `js-early-exit`; RF-14 a RF-16, RF-18, RF-23 a RF-27, RF-46 a RF-48 |
| Los totales se calculan por moneda en `getCartTotalsByCurrency` y se formatean con el `formatPrice` existente; los importes de línea usan `unitPrice * quantity`. | Satisface monedas mixtas en un mismo carrito y conserva el formato de precios actual. | `struct-shared-layer`; RF-34, RF-35, RF-44 |
| El header pasa a una grilla responsive de 3 columnas en móvil (`marca · carrito · cuenta`) y 4 en `sm+` (`cuenta · marca · carrito · búsqueda`). | Ubica el carrito a la izquierda de la hamburguesa en pantallas pequeñas y junto a la izquierda del buscador en medianas/grandes sin mover el resto del chrome. | `fcomp-colocate-styles`, Requisitos no funcionales; RF-1, RF-4, RF-5, RF-6 |
| `LeftOverlaySidebar` suma `side?: 'left' | 'right'` (por defecto `left`) y un estado `isSuspended` para ceder el control cuando hay un modal encima. | Reutiliza el sidebar existente; el menú de cuenta sigue a la izquierda y el carrito se desliza desde la derecha; evita conflictos de foco con la confirmación. | `struct-shared-layer`, `fcomp-single-responsibility`; RF-29, RF-30, RF-31, RF-60 |
| Se crea un `ConfirmDialog` accesible reutilizable para las dos eliminaciones (carrito completo y producto individual), renderizado como hermano del sidebar en el árbol temático y por encima en z-index. | Ambas acciones comparten la misma confirmación accesible; al no estar dentro del panel transformado hereda las variables del tema y puede cubrir toda la ventana. | `struct-shared-layer`, `fcomp-composition-over-props`; RF-36 a RF-39, RF-50 a RF-53, RF-57 a RF-60 |
| El alta desde el detalle se resuelve con `AddToCartPanel`, que conoce la publicación y la tienda (o la resuelve con `getPublicShopByAccount` si falta). El alta desde la tarjeta se resuelve con `QuickAddButton` y un hook `useAddToCart`. | Reutiliza un único flujo de alta con selección de cantidad o una unidad; en el catálogo de tienda no hace red y en el global usa las lecturas públicas existentes. | `fquery-colocate-with-feature`, `fcomp-container-presentational`, `bound-interface-contracts`; RF-19 a RF-28 |
| En catálogo global, la tarjeta no trae `sellerAccountId`; al agregar se resuelve con `getPublication({ productRef })` y `getPublicShopByAccount({ sellerAccountId })`, ambos clientes ya existentes. | Permite agregar al carrito del vendedor correcto sin modificar contratos ni agregar endpoints. | `fquery-single-responsibility`, `bound-interface-contracts`; RF-21, RF-22 |
| Los estilos se mantienen con utilidades Tailwind en los dueños y variables de tema existentes; no se modifica `src/styles.css`; los estilos de lado del sidebar se agregan en `LeftOverlaySidebar.css`. | Conserva el lenguaje visual, el tema de tienda y la encapsulación por componente. | `fcomp-colocate-styles`; Requisitos no funcionales |

## Contrato de datos local

Clave de almacenamiento: `fes-client-web:cart:v1`.

```json
{
  "version": 1,
  "carts": [
    {
      "sellerAccountId": "8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b",
      "shopSlug": "bazar-del-sur-b7k2m9",
      "shopName": "Bazar del Sur",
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
      "updatedAt": 1766400000000
    }
  ]
}
```

Reglas de validación y normalización:

- `version` debe ser `1`; `carts` debe ser un arreglo. Si la raíz es inválida, se descarta todo el contenido y se parte de un estado vacío (RF-17).
- Cada carrito exige `sellerAccountId`, `shopSlug` y `shopName` como cadenas no vacías; `items` como arreglo; `updatedAt` como número finito positivo.
- Cada ítem exige `productId` y `name` no vacíos; `unitPrice` finito y `>= 0`; `currency` no vacío; `quantity` entero `>= 1`; `stock` `null` o entero `>= 0`. Un carrito con ítems inválidos descarta esos ítems; si queda sin ítems, se descarta el carrito.
- Al leer se aplica `pruneExpiredCarts(carts, Date.now())` antes de exponer el estado. Un carrito vence cuando `now - updatedAt >= 2 * 60 * 60 * 1000` (7 200 000 ms) (RF-15, RF-16).
- `shopSlug` almacenado es el slug canónico `buildShopSlug(shop)` (`{slug}-{publicId}`) para navegar a `/shop/{shopSlug}?cart=open` (RF-40).
- Si `localStorage.getItem`, `setItem` o el parseo fallan, se devuelve estado vacío o se ignora la escritura y el storefront sigue operativo (RF-12, RF-17).

**Cubre:** RF-10 a RF-18, RF-35.

## Estructura objetivo

```text
src/app/
├── shared/
│   ├── lib/
│   │   └── cart/
│   │       ├── cart-types.ts                              # ShopCart, CartItem, CartStorage, CartTotals
│   │       ├── cart-constants.ts                          # clave, versión, TTL 2 h
│   │       ├── cart-storage.ts                            # leer/validar/escribir localStorage
│   │       ├── cart-storage.test.ts
│   │       ├── cart-operations.ts                         # add/increment/decrement/remove/prune/totales
│   │       ├── cart-operations.test.ts
│   │       ├── cart-route-target.ts                       # match de rutas global/tienda y shopSlug
│   │       └── cart-route-target.test.ts
│   ├── components/
│   │   ├── Cart/
│   │   │   ├── constants.ts                               # copias en español del carrito
│   │   │   ├── CartProviderContext.ts                     # createContext y tipo del contexto
│   │   │   ├── hooks/
│   │   │   │   ├── use-cart/
│   │   │   │   │   ├── use-cart.ts                        # consumo del contexto
│   │   │   │   │   └── use-cart.test.tsx
│   │   │   │   └── use-add-to-cart/
│   │   │   │       ├── use-add-to-cart.ts                 # alta desde detalle/tarjeta y resolución de tienda
│   │   │   │       └── use-add-to-cart.test.tsx
│   │   │   ├── ui/
│   │   │   │   ├── CartProvider.tsx                       # estado, localStorage, TTL, ?cart=open
│   │   │   │   ├── CartProvider.test.tsx
│   │   │   │   ├── CartButton.tsx                         # icono ShoppingCart, badge y apertura
│   │   │   │   ├── CartButton.test.tsx
│   │   │   │   ├── CartSidebar.tsx                        # LeftOverlaySidebar derecho + lista + modal
│   │   │   │   ├── CartSidebar.test.tsx
│   │   │   │   ├── GlobalCartList.tsx                     # previews por tienda y estado vacío
│   │   │   │   ├── GlobalCartList.test.tsx
│   │   │   │   ├── GlobalCartPreview.tsx                  # tienda, unidades, totales, X y enlace
│   │   │   │   ├── GlobalCartPreview.test.tsx
│   │   │   │   ├── ShopCartList.tsx                       # ítems, totales, Continuar y estado vacío
│   │   │   │   ├── ShopCartList.test.tsx
│   │   │   │   ├── ShopCartItem.tsx                       # nombre, cantidad, precios, -, +, X
│   │   │   │   ├── ShopCartItem.test.tsx
│   │   │   │   ├── CartTotals.tsx                         # totales separados por moneda
│   │   │   │   ├── CartTotals.test.tsx
│   │   │   │   ├── QuickAddButton.tsx                     # acción rápida de tarjeta (1 unidad)
│   │   │   │   ├── QuickAddButton.test.tsx
│   │   │   │   ├── AddToCartPanel.tsx                     # cantidad + agregar en detalle
│   │   │   │   └── AddToCartPanel.test.tsx
│   │   │   └── ...
│   │   ├── ConfirmDialog/
│   │   │   ├── ConfirmDialog.tsx                          # modal accesible reutilizable
│   │   │   └── ConfirmDialog.test.tsx
│   │   ├── LeftOverlaySidebar/
│   │   │   ├── LeftOverlaySidebar.tsx                     # + side, isSuspended
│   │   │   ├── LeftOverlaySidebar.css                     # panel izquierdo/derecho
│   │   │   └── LeftOverlaySidebar.test.tsx
│   │   ├── CatalogResults/
│   │   │   ├── CatalogResults.tsx                         # recibe shop y lo propaga
│   │   │   ├── ProductGrid/ProductGrid.tsx                # recibe shop y lo propaga
│   │   │   ├── ProductCategoryGroups/ProductCategoryGroups.tsx # recibe shop y lo propaga
│   │   │   └── ProductCard/ProductCard.tsx                # renderiza QuickAddButton
│   │   ├── PublicationDetailContent/
│   │   │   ├── PublicationDetailContent.tsx               # renderiza AddToCartPanel tras el stock
│   │   │   └── ...
│   │   └── AccountSession/
│   │       ├── ui/AccountSession.tsx                      # ajuste de columna del botón de menú
│   │       ├── ui/GuestActions.tsx                        # Menu size-7
│   │       └── ui/SignedInActions.tsx                     # Menu size-7
└── views/
    ├── Layout/
    │   ├── Layout.tsx                                     # CartProvider, grilla, CartButton, CartSidebar
    │   └── Layout.test.tsx
    ├── SellerShop/
    │   ├── SellerShop.tsx                                 # pasa state.shop a CatalogResults
    │   └── SellerShop.test.tsx
    ├── Storefront/Storefront.tsx                          # sin cambios funcionales
    ├── PublicationDetail/PublicationDetail.tsx            # sin cambios de contrato
    └── ShopPublicationDetail/ShopPublicationDetail.tsx    # sin cambios de contrato
```

Además, fuera de `src/app/`, se agrega el helper `src/test/render-with-cart.tsx` para pruebas con `CartProvider`. No se crean rutas nuevas ni se modifican `src/app/routes.tsx`, `ProductSearch`, `ShopScope`, `useShop`, `usePublicationDetail` ni los clientes API. Los componentes existentes que rendericen `ProductCard` o `PublicationDetailContent` deben quedar dentro de `CartProvider` (en producción ya lo estarán vía `Layout`; en pruebas se usa el helper).

**Cubre:** estructura y RF-1 a RF-60 (ver matriz de trazabilidad).

## Dominio del carrito (`shared/lib/cart`)

### Tipos y constantes

```ts
type CartItem = {
  productId: string;
  name: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  stock: number | null;
};

type ShopCart = {
  sellerAccountId: string;
  shopSlug: string;
  shopName: string;
  items: CartItem[];
  updatedAt: number;
};

type CartStorage = { version: 1; carts: ShopCart[] };
type CartCurrencyTotal = { currency: string; total: number };
type CartRouteTarget =
  | { mode: 'global' }
  | { mode: 'shop'; shopSlug: string | null; sellerAccountId: string | null };
```

- `CART_STORAGE_KEY = 'fes-client-web:cart:v1'`; `CART_STORAGE_VERSION = 1`; `CART_TTL_MS = 2 * 60 * 60 * 1000`.
- `CartRouteTarget` se calcula con `matchPath` sobre `/`, `/publication/:productRef`, `/shop/:shopSlug` y `/shop/:shopSlug/publication/:productRef`. Cualquier ruta no reconocida se trata como global para mantener visible el chrome sin romper la navegación.

### Operaciones puras

- `addCartItem(carts, shop, item, quantity, now)`:
  1. Rechaza sin cambios si `quantity` no es entero `>= 1`, si `stock !== null && stock <= 0` (RF-26) o si el ítem existente ya alcanzó el stock.
  2. Busca el carrito por `sellerAccountId`; si no existe, lo crea con `shopSlug` y `shopName` recibidos.
  3. Busca el ítem por `productId`; si existe, calcula la nueva cantidad sumando la solicitada sin duplicar la línea (RF-23). Si no existe, la cantidad inicial es la solicitada.
  4. Si `stock !== null`, la cantidad resultante se limita a `Math.min(calculada, stock)` (RF-24, RF-27); si `stock === null`, no hay tope (RF-25).
  5. Si la cantidad resultante es mayor a la existente, actualiza el snapshot del producto (`name`, `unitPrice`, `currency`, `stock`), actualiza `updatedAt = now` y devuelve el nuevo estado. Si no hay cambio efectivo, devuelve el mismo estado sin reescribir ni actualizar `updatedAt`.
- `incrementCartItem(carts, sellerAccountId, productId, now)`: suma 1 si el ítem existe y `stock === null || (stock > 0 && quantity < stock)`; si no, devuelve sin cambios (RF-46, RF-47).
- `decrementCartItem(carts, sellerAccountId, productId, now)`: resta 1 solo si `quantity > 1`; nunca deja cantidad menor a 1 y actualiza `updatedAt` cuando cambia (RF-48).
- `removeCartItem(carts, sellerAccountId, productId, now)`: elimina el ítem; si el carrito queda vacío, elimina el carrito completo (RF-18, RF-52); si quedan ítems, actualiza `updatedAt`.
- `removeCart(carts, sellerAccountId)`: elimina el carrito de esa tienda (RF-38).
- `pruneExpiredCarts(carts, now)`: filtra carritos con `now - updatedAt < CART_TTL_MS` (RF-15, RF-16).
- `getCartUnitCount(cart)`: suma `quantity` de todos los ítems (RF-8, RF-9, RF-34).
- `getCartTotalsByCurrency(cart)`: agrupa `unitPrice * quantity` por `currency` en orden de primera aparición y devuelve `CartCurrencyTotal[]` (RF-35, RF-44).

### Almacenamiento

- `readCartStorage(storage)` valida y normaliza el JSON; si falla el acceso o el parseo devuelve `{ version: 1, carts: [] }`; descarta carritos/ítems inválidos y aplica `pruneExpiredCarts` con la hora actual (RF-12, RF-13, RF-15 a RF-17).
- `writeCartStorage(storage, data)` envuelve `setItem` en `try/catch`; un error no interrumpe la UI ni borra el estado en memoria (RF-17).
- Las pruebas usan un `Storage` falso o `localStorage` de jsdom limpiando entre casos.

## Provider y contexto (`CartProvider`)

- `CartProvider` recibe `currentShop: PublicShop | null` desde `Layout` y envuelve todo el árbol del storefront dentro del router.
- Estado inicial: lectura perezosa de `localStorage`; estado vacío si falla.
- Efecto de persistencia: ante cada cambio de `carts`, escribe en `localStorage` con `writeCartStorage`; las fallas se ignoran.
- Efecto de vencimiento: calcula el próximo vencimiento (`min(updatedAt + CART_TTL_MS)`), programa un temporizador y al dispararse poda con `pruneExpiredCarts(carts, Date.now())`. Se reprograma al cambiar `carts` y se limpia al desmontar; opcionalmente se poda también al volver a foco/visibilidad para pestañas dormidas (RF-15, RF-16).
- Estado del sidebar: `isCartOpen`, `openCart`, `closeCart`. Al cerrar, si la URL tiene `cart=open`, elimina solo ese parámetro con `setSearchParams(..., { replace: true })` conservando los demás.
- Efecto `?cart=open`: cuando `CartRouteTarget.mode === 'shop'` y `searchParams.get('cart') === 'open'`, abre el sidebar (RF-32).
- Objetivo de ruta:
  - En modo global, el badge usa `carts.length`.
  - En modo tienda, resuelve `sellerAccountId` con `currentShop?.sellerAccountId`, o como respaldo mientras carga, con el carrito cuyo `shopSlug` coincide con el segmento de la URL; el carrito vigente es el de ese `sellerAccountId` y el badge usa `getCartUnitCount(cart ?? vacío)` (RF-7, RF-8, RF-9).
- Acciones expuestas: `addItem(shop, item, quantity)`, `incrementItem(sellerAccountId, productId)`, `decrementItem(sellerAccountId, productId)`, `removeItem(sellerAccountId, productId)`, `removeCart(sellerAccountId)`, además de `openCart`/`closeCart`.
- Cada acción usa las operaciones puras con `Date.now()`, actualiza el estado solo si hubo cambio y mantiene el orden de los carritos.
- El contexto expone `carts`, `target`, `activeCart`, `isOpen`, las acciones y los contadores calculados. `useCart` lanza un error claro si se usa fuera del provider para detectar montajes incorrectos en pruebas.

**Cubre:** RF-7 a RF-18, RF-28 a RF-32, RF-38, RF-46 a RF-48, RF-52, RF-55.

## Header y ubicación responsive

`Layout` mantiene el contenedor temático y el `<Outlet />`; cambia la grilla del header y agrega el carrito:

- Base móvil: `grid-cols-[minmax(0,1fr)_auto_auto]` con dos filas.
  - Marca: `col-start-1 row-start-1`.
  - `CartButton`: `col-start-2 row-start-1` (queda a la izquierda del botón de menú).
  - `AccountSession`: su wrapper pasa a `col-start-3 row-start-1`; el botón de cuenta sigue en `sm:col-start-1 sm:row-start-1`.
  - Buscador: `col-span-3 row-start-2`.
- `sm+`: `sm:grid-cols-[auto_minmax(0,auto)_auto_minmax(0,1fr)]` en una fila.
  - Cuenta: `sm:col-start-1`.
  - Marca: `sm:col-start-2`.
  - `CartButton`: `sm:col-start-3` (inmediatamente a la izquierda del buscador).
  - Buscador: `sm:col-start-4 sm:col-span-1`.
- `ACCOUNT_HEADER_ACTION_CLASS` existente se mantiene para el botón de menú; `Menu` de `SignedInActions` y `GuestActions` baja de `size-9` a `size-7` (RF-6).
- `CartButton`:
  - `<button type="button">` con área mínima de 44 px, mismo patrón visual que el botón de menú (`text-accent`, `bg-transparent`, hover `bg-accent/10`, foco visible) y `aria-label` que incluye contexto y cantidad (por ejemplo «Abrir carrito, 2 carritos» en global o «Abrir carrito, 3 unidades en esta tienda» en tienda).
  - Icono `ShoppingCart` de `lucide-react` con `aria-hidden="true"`, clase `size-7` y color de acento (RF-1, RF-2).
  - Badge visible con el contador (incluido `0` cuando corresponde), relleno con `bg-accent`, texto `text-on-accent`, `aria-hidden="true"` para no duplicar el nombre accesible. Posicionado en la esquina superior derecha del botón con `absolute` (RF-3, RF-7 a RF-9).
  - Al hacer clic llama `openCart()` (RF-29).
- El badge no se oculta en ninguna ruta y el icono no depende de la sesión (RF-1).

**Cubre:** RF-1 a RF-9, RF-29, RF-30.

## `LeftOverlaySidebar` con lado y suspensión

- Se agrega prop `side?: 'left' | 'right'` con valor por defecto `'left'`. `AccountSession` no la pasa y conserva el comportamiento izquierdo actual (RF-30).
- CSS en `LeftOverlaySidebar.css`:
  - `.sidebar-panel-left` cerrado en `translateX(-100%)`; `.sidebar-panel-right` cerrado en `translateX(100%)` y `margin-left: auto` para alinearse al borde derecho dentro del overlay fijo.
  - `.sidebar-panel-open` mantiene `translateX(0)`; se conserva la transición de 250 ms y la reducción de movimiento.
- Se agrega prop `isSuspended?: boolean` (por defecto `false`):
  - Mientras está suspendido, el sidebar no cierra con Escape, no se cierra al pulsar el fondo, no ejecuta su trampa de foco y aplica `inert`/`aria-hidden` al panel para que el modal de confirmación sea el único diálogo activo (RF-60).
  - La restauración de foco del sidebar no se dispara al abrir el modal; la maneja el modal al cerrarse (RF-58).
- Se conservan el foco inicial al botón de cierre, el bloqueo de scroll del body, la trampa de foco por Tab/Shift+Tab, el cierre por botón/fondo/Escape y la restauración del foco al control que abrió el sidebar (RF-31). Las pruebas existentes se actualizan para verificar el lado por defecto y se agregan casos para `right` y `isSuspended`.
- El carrito usa `side="right"`, `label="Carrito"` y `closeLabel="Cerrar carrito"`.

**Cubre:** RF-29 a RF-31, RF-59, RF-60.

## `ConfirmDialog`

Componente reutilizable en `shared/components/ConfirmDialog/`:

- Props: `isOpen`, `title`, `message`, `confirmLabel`, `cancelLabel`, `onConfirm`, `onCancel`.
- Renderiza una superposición `fixed inset-0 z-[80]` por encima del sidebar (`z-[70]`), con tarjeta centrada `bg-card text-foreground border-2 border-border rounded-2xl`, responsive desde 320 px y scroll interno si el mensaje es largo.
- Semántica: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` y `aria-describedby` apuntando a título y mensaje; botones «Cancelar» y confirmar con al menos 44 px (RF-57).
- Comportamiento:
  - Al abrir guarda el elemento activo, enfoca el botón de cancelar (acción segura por defecto) y bloquea el foco dentro del diálogo con Tab/Shift+Tab (RF-58, RF-59).
  - Escape, clic en el fondo y botón «Cancelar» llaman `onCancel` sin modificar el carrito; «Confirmar» llama `onConfirm` (RF-39, RF-53).
  - Al cerrar devuelve el foco al disparador si sigue conectado; si el disparador desapareció tras confirmar una eliminación, el dueño del diálogo decide el foco de reemplazo dentro del sidebar (RF-58).
  - Usa listeners en fase de captura para que Escape/Tab no lleguen a la trampa del sidebar mientras `LeftOverlaySidebar` está suspendido (RF-60).

**Cubre:** RF-37 a RF-39, RF-51, RF-53, RF-57 a RF-60.

## Sidebar del carrito

`CartSidebar` vive dentro de `CartProvider` y se renderiza en `Layout` dentro del contenedor temático:

- Renderiza `LeftOverlaySidebar` con `side="right"` y `isOpen` del contexto; el `onClose` llama `closeCart` (y elimina `?cart=open` si está presente).
- Según `target.mode`:
  - Global: `GlobalCartList` con todos los carritos vigentes.
  - Tienda: `ShopCartList` con el carrito del `sellerAccountId` activo.
- Mantiene el estado `pendingRemoval`:
  - `{ kind: 'cart', sellerAccountId, shopName }` para eliminar un carrito completo.
  - `{ kind: 'item', sellerAccountId, productId, productName }` para quitar un producto.
- Mientras `pendingRemoval !== null`, pasa `isSuspended` al sidebar y renderiza `ConfirmDialog` como hermano del sidebar en el árbol temático, con textos en español y acciones que llaman `removeCart` o `removeItem` y luego cierran el modal (RF-37, RF-38, RF-51, RF-52).
- Un `aria-live="polite"` oculto anuncia cambios relevantes (por ejemplo «Producto eliminado del carrito») sin mover el foco.

### Listado global

`GlobalCartList` y `GlobalCartPreview`:

- Si no hay carritos vigentes, muestran un estado vacío en español, por ejemplo «Tu carrito está vacío» y «Agregá productos desde las tiendas para verlos acá» (RF-41).
- Lista vertical `<ul role="list">` con una preview por carrito; el orden es el de los carritos guardados (uno por tienda) (RF-33, RF-42).
- Cada preview es un `<li>` relativo con:
  - Un `<Link>` principal (área clickeable) a `buildShopPath(cart.shopSlug) + '?cart=open'`, con `onClick={openCart}`, que muestra:
    - nombre de la tienda (`cart.shopName`),
    - cantidad total de unidades (`getCartUnitCount(cart)`),
    - totales por moneda mediante `CartTotals` con `formatPrice` (RF-34, RF-35, RF-40).
  - Un botón `X` (`X` de `lucide-react`) posicionado en la esquina superior derecha con `z-10` por encima del enlace, área mínima de 44 px y `aria-label={`Eliminar carrito de ${cart.shopName}`}`. Al pulsarlo no navega: abre la confirmación de carrito (RF-36, RF-37).
  - El botón `X` es hermano del `Link`, no está anidado, para conservar HTML semántico y navegación por teclado.
- Confirmación de carrito: título «¿Eliminar el carrito?», mensaje con el nombre de la tienda, confirmar «Eliminar carrito» y cancelar «Cancelar». Confirmar ejecuta `removeCart`; cancelar conserva el carrito (RF-38, RF-39).
- Clic en cualquier otra parte de la preview sigue el enlace a la tienda con `?cart=open` (RF-40).

### Listado de tienda

`ShopCartList` y `ShopCartItem`:

- Busca el carrito del `sellerAccountId` activo. Si no existe o no tiene ítems, muestra estado vacío en español, por ejemplo «Tu carrito de esta tienda está vacío» (RF-56).
- Lista `<ul>` de ítems con:
  - Nombre del producto.
  - Cantidad seleccionada.
  - Precio unitario formateado con `formatPrice(unitPrice, currency)`.
  - Total de línea formateado con `formatPrice(unitPrice * quantity, currency)` (RF-44).
  - Botón `-` con icono `Minus` y `aria-label` «Reducir cantidad de {nombre}»; deshabilitado cuando `quantity <= 1` (RF-45, RF-48).
  - Botón `+` con icono `Plus` y `aria-label` «Aumentar cantidad de {nombre}»; deshabilitado cuando `stock !== null && (stock <= 0 || quantity >= stock)`; habilitado sin tope cuando `stock === null` (RF-45 a RF-47).
  - Botón `X` en la esquina superior derecha con `aria-label` «Quitar {nombre} del carrito» que abre la confirmación de producto (RF-50, RF-51).
- Los botones `-`/`+` llaman sólo a `decrementItem`/`incrementItem` del contexto; no realizan `fetch` ni llaman a APIs (RF-49).
- Debajo de la lista, `CartTotals` muestra los totales del carrito separados por moneda con `formatPrice` (RF-35).
- Si hay al menos un ítem, se muestra un `<button type="button">` de ancho completo (`w-full`, `min-h-11`, `rounded-xl`, `bg-accent`, `text-on-accent`, `font-display font-bold`) con el texto exacto «Continuar la compra». No tiene `onClick`, no es enlace, no envía formularios y no realiza ninguna llamada ni navegación (RF-54, RF-55). Al hacer clic no ocurre nada; no se usa `disabled` para mantenerlo visible y enfocable.
- Confirmación de producto: título «¿Quitar producto?», mensaje con el nombre del producto, confirmar «Quitar» y cancelar «Cancelar». Confirmar ejecuta `removeItem`; si era el último ítem, el carrito se descarta y el sidebar muestra el estado vacío (RF-18, RF-52, RF-53).

**Cubre:** RF-18, RF-33 a RF-56, RF-57 a RF-60.

## Alta de productos

### Hook `useAddToCart`

Vive en `shared/components/Cart/hooks/use-add-to-cart/` y usa `useCart` más los clientes existentes `getPublication` (`shared/api/catalog/get-publication`) y `getPublicShopByAccount` (`shared/api/account/get-public-shop-by-account`). No crea clientes ni endpoints nuevos.

- `addFromDetail({ publication, shop, quantity })`:
  1. Verifica que `quantity` sea entero `>= 1`; si `publication.stock === 0`, no agrega (RF-26).
  2. Si `shop` está disponible (detalle dentro de tienda o detalle global con tienda ya resuelta), arma `{ sellerAccountId: shop.sellerAccountId, shopSlug: buildShopSlug(shop), shopName: shop.name }` sin red (RF-19, RF-22).
  3. Si `shop` es `null` (detalle global sin tienda resuelta), llama `getPublicShopByAccount({ sellerAccountId: publication.sellerAccountId })`; si devuelve `null` o falla, lanza un error para mostrar el mensaje de fallo sin modificar el carrito.
  4. Si la tienda resuelta no coincide con `publication.sellerAccountId` (respuesta inesperada), trata como error y no agrega.
  5. Ejecuta `addItem` con snapshot `{ productId: publication.id, name: publication.name, unitPrice: publication.price, currency: publication.currency, stock: publication.stock }` y la cantidad elegida. La operación pura aplica tope de stock y suma a una línea existente (RF-23, RF-24, RF-25, RF-27).
- `addFromCard({ product, shop })`:
  1. Si `product.stock === 0`, no agrega (RF-26).
  2. Si `shop` está disponible (catálogo de tienda, donde la lista está filtrada por `sellerAccountId`), agrega una unidad con el snapshot de `product` sin hacer red (RF-21, RF-22).
  3. Si `shop` es `null` (catálogo global), llama `getPublication({ productRef: buildProductRef(product) })` para obtener `sellerAccountId`, precio, moneda, stock y nombre vigentes; si devuelve `null` o falla, lanza error sin modificar el carrito. Luego llama `getPublicShopByAccount({ sellerAccountId })`; si devuelve `null` o falla, lanza error sin modificar el carrito. Finalmente agrega una unidad (RF-21, RF-22).
  4. No navega en ningún caso (RF-21).
- El hook ignora actualizaciones de estado si el componente se desmontó y expone `isPending` y el error de la última operación para que la UI muestre estado ocupado y `role="alert"`/`aria-live`.

**Cubre:** RF-19 a RF-28, RF-49.

### Tarjeta del catálogo (`ProductCard` + `QuickAddButton`)

- `ProductCard` recibe `shop?: PublicShop | null` (por defecto `null`) y renderiza `QuickAddButton` dentro de la tarjeta, en una fila con el precio o junto al borde inferior derecho, con `relative z-20` por encima del `<Link>` absoluto `z-10` que cubre la tarjeta.
- `QuickAddButton`:
  - Botón con icono `ShoppingCart` (o `Plus`) de `lucide-react`, área mínima de 44 px, `aria-label={`Agregar ${product.name} al carrito`}` y foco visible.
  - Deshabilitado cuando `product.stock === 0` o mientras `isPending` (RF-26).
  - Al hacer clic llama `addFromCard({ product, shop })`, evita la navegación del enlace de la tarjeta (`preventDefault`/`stopPropagation`) y agrega una unidad (RF-21).
  - En éxito anuncia el alta en una región `sr-only`/`aria-live`; en error muestra un mensaje accesible sin alterar el catálogo.
  - En el catálogo de tienda no usa red (RF-22); en el global resuelve vendedor y tienda con las lecturas existentes.
- Propagación de `shop`:
  - `SellerShop` pasa `state.shop` a `CatalogResults`.
  - `CatalogResults` acepta `shop?: PublicShop | null` y lo pasa a `ProductGrid` y `ProductCategoryGroups`.
  - `ProductCategoryGroups` lo reenvía a `ProductGrid`.
  - `ProductGrid` lo reenvía a `ProductCard`.
  - `Storefront` no pasa `shop` (queda `null`), por lo que la tarjeta global usa la resolución por APIs (RF-22).
- Las pruebas existentes de `ProductCard`, `ProductGrid`, `ProductCategoryGroups`, `CatalogResults`, `SellerShop` y `Storefront` se actualizan con el helper de `CartProvider` y el nuevo fixture opcional.

**Cubre:** RF-21, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27, RF-28.

### Detalle de publicación (`AddToCartPanel`)

- `PublicationDetailContent` recibe las mismas props (`publication`, `shop`) y renderiza `AddToCartPanel` entre la línea de stock (`formatStockLabel`) y la sección de descripción, sin alterar el resto del detalle.
- `AddToCartPanel`:
  - Mantiene estado local de cantidad (por defecto 1) con un `<input type="number" inputMode="numeric" min="1">` y etiqueta accesible «Cantidad». Si `stock !== null`, agrega `max={stock}` y normaliza valores fuera de rango a `1..stock`; si `stock === null`, no pone máximo (RF-20, RF-25).
  - Si `stock === 0`, deshabilita el control de cantidad y el botón «Agregar al carrito», y muestra el estado sin stock existente (RF-26).
  - Botón «Agregar al carrito» con `aria-busy` mientras `isPending`; llama `addFromDetail({ publication, shop, quantity })` (RF-19).
  - En detalle dentro de tienda usa el `shop` recibido sin red; en detalle global usa el `shop` ya cargado por `usePublicationDetail` o, si es `null`, lo resuelve con `getPublicShopByAccount` al pulsar (RF-22).
  - Anuncia éxito/error en una región accesible; no navega (RF-28).
  - Si la adición supera el stock existente en el carrito, la operación pura ajusta la cantidad al stock sin superarlo (RF-24, RF-27).

**Cubre:** RF-19, RF-20, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27, RF-28.

## Copias, formato y estilos

- `shared/components/Cart/constants.ts` concentra los textos en español: etiquetas del botón/cierre, estados vacíos global y de tienda, títulos/mensajes/acciones de confirmación, etiquetas accesibles de `-`, `+`, `X`, alta rápida, cantidad y mensajes de éxito/error.
- Se reutiliza `formatPrice` para precio unitario, total de línea y totales por moneda (RF-35, RF-44).
- Se reutilizan las variables de tema (`accent`, `on-accent`, `card`, `foreground`, `border`, `ring`, `primary`) para que el sidebar, el botón «Continuar la compra» y el modal respeten el tema de la tienda; fuera de tienda se usan los valores por defecto.
- Estilos responsivos con utilidades Tailwind; los textos largos usan `min-w-0` y `break-words`; las listas tienen `overflow-y-auto` dentro del panel y las acciones mantienen áreas de 44 px.
- No se agregan dependencias: `lucide-react` ya incluye `ShoppingCart`, `X`, `Minus` y `Plus` en la versión fijada.

**Cubre:** Requisitos no funcionales, RF-2, RF-3, RF-35, RF-44, RF-54.

## Accesibilidad y comportamiento

- Header: `CartButton` es un `<button>` con nombre accesible que incluye contexto y cantidad; el badge visible queda oculto a tecnología asistiva para no duplicar el anuncio.
- Sidebar: conserva `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, foco inicial, trampa de foco, Escape, cierre por fondo y retorno de foco (RF-31).
- Modal de confirmación: diálogo con título/descripción, foco inicial en cancelar, trampa de foco, Escape/clic fuera cancelan, retorno de foco al cerrar y suspensión del sidebar de fondo (RF-57 a RF-60).
- Controles `-`/`+`/`X`: `<button type="button">` con `aria-label` en español y estado `disabled` reflejado semánticamente (RF-45 a RF-48, RF-50, RF-51).
- Cambios de cantidad, altas y eliminaciones se reflejan sin recargar el documento; los anuncios de estado usan regiones `aria-live` discretas.
- En 320 px el header no desborda, el sidebar usa `max-w-[85vw]` existente, los nombres largos se parten y las listas tienen scroll vertical interno.
- La ruta `?cart=open` abre el sidebar en tienda y al cerrarlo se elimina el parámetro con `replace` sin perder búsqueda, página ni tamaño.

## Estrategia de pruebas

| Nivel | Archivos | Qué verifica |
| --- | --- | --- |
| Dominio puro | `cart-operations.test.ts` | Alta en carrito nuevo y existente, prevención de duplicados, incremento hasta stock, stock nulo ilimitado, stock 0 bloqueado, excedente ajustado al stock, decremento mínimo 1, eliminación de ítem y descarte del carrito vacío, `updatedAt` en cada edición efectiva, poda de vencidos a las 2 h, totales por moneda y unidades. |
| Almacenamiento | `cart-storage.test.ts` | Lectura vacía, JSON corrupto, versión incorrecta, carritos/ítems inválidos descartados, expiración al leer, escritura en `localStorage` y tolerancia a errores de lectura/escritura. |
| Rutas del carrito | `cart-route-target.test.ts` | Detección de `/`, `/publication/:productRef`, `/shop/:shopSlug` y detalle anidado; extracción de `shopSlug`; rutas desconocidas como global. |
| Provider y hook | `CartProvider.test.tsx`, `use-cart.test.tsx` | Hidratación desde almacenamiento, persistencia en cambios, temporizador de vencimiento con `vi.useFakeTimers`, badge global como cantidad de carritos, badge de tienda como suma de unidades, 0 sin carrito, apertura/cierre, `?cart=open` abre y cerrar quita el parámetro, acciones actualizan estado. |
| `LeftOverlaySidebar` | `LeftOverlaySidebar.test.tsx` | Regresión del lado izquierdo por defecto, lado derecho con clases/transform y alineación, cierre por botón/fondo/Escape, foco y trampa, suspensión sin cerrar ni atrapar foco. |
| `ConfirmDialog` | `ConfirmDialog.test.tsx` | Render accesible con título/mensaje/acciones, foco inicial, trampa Tab/Shift+Tab, Escape y fondo cancelan, confirmar llama `onConfirm`, restauración de foco. |
| Header | `Layout.test.tsx`, `CartButton.test.tsx`, `AccountSession.test.tsx` | Icono siempre visible, `ShoppingCart` y `size-7`, badge con color de acento y conteos, posición responsive (grid/orden de columnas), `Menu` `size-7`, botón de cuenta y sesión sin regresiones. |
| Listado global | `GlobalCartList.test.tsx`, `GlobalCartPreview.test.tsx` | Una preview por carrito en lista vertical, nombre de tienda, unidades, totales y monedas mixtas, enlace a `/shop/{shopSlug}?cart=open`, clic en preview navega/abre, `X` separado del enlace, modal confirmar/cancelar, estado vacío. |
| Listado de tienda | `ShopCartList.test.tsx`, `ShopCartItem.test.tsx`, `CartTotals.test.tsx` | Ítems con nombre, cantidad, precio unitario y total; `+`/`-` actualizan y no hacen `fetch`; `-` deshabilitado en 1; `+` deshabilitado en stock y stock 0; stock nulo permite aumentar; `X` con confirmación; quitar último deja estado vacío; totales separados por moneda; botón «Continuar la compra» con clases de acento, ancho completo y sin navegación ni llamada al pulsar. |
| Alta | `AddToCartPanel.test.tsx`, `QuickAddButton.test.tsx`, `use-add-to-cart.test.tsx` | Selección de cantidad válida y tope; stock 0 bloquea; alta desde detalle con tienda resuelta sin red; detalle global resuelve tienda con `getPublicShopByAccount`; tarjeta en tienda no hace red; tarjeta global usa `getPublication` con `productRef` y `getPublicShopByAccount`; errores de lectura no modifican el carrito; cantidad resultante no supera stock; alta existente incrementa. |
| Integración | Pruebas de `Layout` con router/memoria y `CartProvider`; `SellerShop`, `Storefront`, `PublicationDetail`, `ShopPublicationDetail` | Alta desde catálogo global/tienda y detalle; badge cambia en cada ruta; preview navega a tienda con sidebar abierto; cierre limpia `?cart=open`; persistencia al remontar; carritos de dos tiendas no se mezclan; vencimiento retira carrito de badge y sidebar. |
| Regresión | Pruebas existentes de `ProductCard`, `ProductGrid`, `ProductCategoryGroups`, `CatalogResults`, `PublicationDetailContent`, `ShopPublicationDetail`, `SellerShop`, `Storefront`, `Layout` y `AccountSession` | Se envuelven con `render-with-cart`, se agrega `shop` cuando corresponde y se actualizan expectativas del header y `Menu`; no se rompen búsqueda, paginación, agrupación, tema, navegación ni sesión. |

- Cobertura mínima exigida por el repo: 90 % de líneas (`npm run coverage:check`).
- Los tests usan fake timers solo donde prueban TTL para evitar esperas reales.
- Todas las expectativas de texto visible y nombres accesibles usan los textos en español de `constants.ts`.

**Cubre:** Requisitos no funcionales y RF-1 a RF-60.

## Trazabilidad de RF

| RF | Cobertura técnica |
| --- | --- |
| RF-1 | `CartButton` renderizado siempre en `Layout` sin condicionar por ruta ni sesión. |
| RF-2 | `CartButton` usa `ShoppingCart` de `lucide-react` con `size-7` y `text-accent`. |
| RF-3 | `CartButton` renderiza badge `bg-accent`/`text-on-accent` con el contador. |
| RF-4 | Grilla móvil de `Layout`: columnas marca, carrito, cuenta; carrito `col-start-2`, cuenta `col-start-3`. |
| RF-5 | Grilla `sm+`: cuenta, marca, carrito, búsqueda; carrito `sm:col-start-3` y buscador `sm:col-start-4`. |
| RF-6 | `Menu` en `SignedInActions` y `GuestActions` con `size-7`. |
| RF-7 | `CartProvider`/`CartButton`: modo global calcula `carts.length` tras podar vencidos. |
| RF-8 | Modo tienda resuelve carrito activo y muestra `getCartUnitCount(cart)`. |
| RF-9 | Sin carrito para la tienda activa, `getCartUnitCount` recibe carrito vacío y el badge muestra 0. |
| RF-10 | `ShopCart` se busca/crea por `sellerAccountId` en `addCartItem` y se elimina por esa clave. |
| RF-11 | `CartStorage.carts` admite varios `ShopCart` y el provider los mantiene en un arreglo. |
| RF-12 | `cart-storage` lee/escribe `localStorage`; `CartProvider` hidrata al montar y persiste cada cambio. |
| RF-13 | Tipos y validación de `ShopCart`/`CartItem` con `shopSlug`, `shopName`, `sellerAccountId`, snapshots de producto y `updatedAt`. |
| RF-14 | Operaciones `addCartItem`, `incrementCartItem`, `decrementCartItem` y `removeCartItem` fijan `updatedAt = now` solo si hay cambio efectivo. |
| RF-15 | `CART_TTL_MS` de 2 h y `pruneExpiredCarts` con `now - updatedAt >= CART_TTL_MS`. |
| RF-16 | Provider poda al iniciar, al mutar y con temporizador al próximo vencimiento antes de exponer `carts`, badge y sidebar. |
| RF-17 | `readCartStorage` valida forma y descarta inválidos; `writeCartStorage` y lectura usan `try/catch`; el estado en memoria sigue operativo. |
| RF-18 | `removeCartItem` elimina el carrito cuando no quedan ítems; `ShopCartList` muestra estado vacío. |
| RF-19 | `AddToCartPanel` llama `addFromDetail` con la cantidad seleccionada. |
| RF-20 | `AddToCartPanel` ofrece input numérico con etiqueta, mínimo 1 y máximo stock cuando existe. |
| RF-21 | `QuickAddButton` en `ProductCard` llama `addFromCard` con cantidad 1 sin navegar. |
| RF-22 | `useAddToCart` usa tienda actual en contexto de tienda y resuelve tienda/vendedor en global con las lecturas existentes. |
| RF-23 | `addCartItem` busca el ítem por `productId` e incrementa su cantidad sin duplicar. |
| RF-24 | `addCartItem` e `incrementCartItem` limitan la cantidad a `stock` cuando no es `null`; controles `+` deshabilitados en el tope. |
| RF-25 | `stock === null` no tiene tope en operaciones ni en el control `+`. |
| RF-26 | `stock <= 0` bloquea alta e incremento en operaciones y deshabilita controles de alta y `+`. |
| RF-27 | `addCartItem` hace `Math.min(existente + solicitada, stock)` cuando hay stock configurado. |
| RF-28 | Las acciones del provider actualizan `carts` en memoria; React re-renderiza badge, sidebar y listas sin recargar. |
| RF-29 | `CartButton` llama `openCart` y `CartSidebar` usa `LeftOverlaySidebar side="right"`. |
| RF-30 | `AccountSession` usa `LeftOverlaySidebar` sin `side`, con valor por defecto `left`. |
| RF-31 | `LeftOverlaySidebar` conserva cierre por botón/fondo/Escape, foco inicial, trampa y restauración de foco. |
| RF-32 | `CartProvider` atiende `?cart=open` en modo tienda y abre el sidebar. |
| RF-33 | `GlobalCartList` renderiza una `GlobalCartPreview` por carrito en `<ul>` vertical. |
| RF-34 | `GlobalCartPreview` muestra `shopName`, `getCartUnitCount(cart)` y `CartTotals`. |
| RF-35 | `getCartTotalsByCurrency` agrupa por moneda y `CartTotals` lo usa en preview global y carrito de tienda. |
| RF-36 | `GlobalCartPreview` renderiza botón `X` absoluto en esquina superior derecha, separado del enlace. |
| RF-37 | `X` de preview setea `pendingRemoval` de tipo carrito y abre `ConfirmDialog`. |
| RF-38 | Confirmar carrito llama `removeCart` y cierra el modal; el estado actualiza badge y lista. |
| RF-39 | Cancelar/Escape/fondo llaman `onCancel`, cierran el modal y no ejecutan `removeCart`. |
| RF-40 | `GlobalCartPreview` enlaza a `buildShopPath(shopSlug) + '?cart=open'` y abre el sidebar; el botón `X` está por encima y no propaga navegación. |
| RF-41 | `GlobalCartList` sin carritos muestra el estado vacío configurado en `constants.ts`. |
| RF-42 | Un carrito por `sellerAccountId` y una preview por elemento de `carts`. |
| RF-43 | `CartSidebar` en modo tienda renderiza `ShopCartList` con el carrito del `sellerAccountId` activo. |
| RF-44 | `ShopCartItem` muestra nombre, cantidad, `formatPrice(unitPrice, currency)` y `formatPrice(unitPrice * quantity, currency)`. |
| RF-45 | `ShopCartItem` renderiza botones `-` (`Minus`) y `+` (`Plus`) con etiquetas accesibles. |
| RF-46 | Botón `+` llama `incrementItem`, que suma 1 si el stock lo permite. |
| RF-47 | `+` se deshabilita y `incrementCartItem` no cambia si `stock <= 0` o `quantity >= stock`. |
| RF-48 | `-` se deshabilita en `quantity <= 1` y `decrementCartItem` no baja de 1. |
| RF-49 | `incrementItem`/`decrementItem` solo invocan operaciones puras y actualizan estado local; no usan clientes API ni `fetch`. |
| RF-50 | `ShopCartItem` renderiza botón `X` en la esquina superior derecha. |
| RF-51 | `X` de ítem setea `pendingRemoval` de tipo ítem y abre `ConfirmDialog`. |
| RF-52 | Confirmar ítem llama `removeItem`; el estado actualiza badge, totales y lista (o descarta el carrito si era el último). |
| RF-53 | Cancelar/Escape/fondo cierran el modal sin llamar `removeItem`. |
| RF-54 | `ShopCartList` con al menos un ítem renderiza botón de ancho completo `bg-accent text-on-accent` con «Continuar la compra». |
| RF-55 | El botón es `<button type="button">` sin `onClick`, sin enlace y sin llamada a API. |
| RF-56 | `ShopCartList` sin carrito o sin ítems muestra el estado vacío configurado. |
| RF-57 | `ConfirmDialog` renderiza título, mensaje, botón confirmar y botón cancelar con textos en español. |
| RF-58 | `ConfirmDialog` enfoca cancelar al abrir, escucha Escape y restaura el disparador al cerrar (o foco de reemplazo del dueño). |
| RF-59 | `ConfirmDialog` trampa Tab/Shift+Tab dentro del diálogo. |
| RF-60 | `CartSidebar` pasa `isSuspended` al sidebar mientras el modal está abierto; el modal usa z-index superior y captura Escape/Tab en captura. |

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| La tarjeta del catálogo global no expone `sellerAccountId` en el contrato de listado. | Resolver el vendedor y la tienda con las lecturas públicas existentes `getPublication` y `getPublicShopByAccount` solo al agregar desde vista global; en tienda no hay red. Pruebas de contrato de ambos caminos y de fallo sin mutación. |
| Deriva entre carritos persistidos de una versión anterior o datos corruptos. | Clave versionada, validación estricta por campo y descarte de lo inválido; nunca romper el render; pruebas de corrupción y versión. |
| Temporizador de TTL no se actualiza si el carrito se edita justo antes de vencer. | El efecto reprograma el próximo vencimiento en cada cambio de `carts` y limpia el timeout anterior; pruebas con fake timers y ediciones sucesivas. |
| Conflicto de foco entre la trampa del sidebar y el modal de confirmación. | `LeftOverlaySidebar` acepta `isSuspended`; el modal se renderiza fuera del panel transformado, con z-index superior, trampa propia y listeners de captura; pruebas de teclado y foco. |
| Regresión del header en móvil y escritorio por el cambio de grilla y la nueva columna del carrito. | Grilla explícita por breakpoint, conservación de los `sm:col-start-*` existentes, pruebas de clases/estructura y comprobación manual en 320 px y escritorio. |
| Pruebas existentes de `ProductCard`, `CatalogResults` y vistas fallan al consumir el contexto del carrito. | Helper `render-with-cart`, actualización de fixtures con `shop` y ejecución completa de `npm test`. |
| Precios con decimales y monedas mixtas generan totales confusos. | Cálculo por moneda en utilidad pura y formato con el `formatPrice` existente; pruebas con varias monedas y totales de línea. |
| Un carrito guarda un `shopSlug` anterior tras un cambio de slug de tienda. | La navegación a `/shop/{shopSlug}?cart=open` usa el slug guardado, que sigue resolviendo por `publicId`; `ShopScope` redirige al slug canónico conservando `?cart=open` y el provider resuelve el carrito por `sellerAccountId` de `chrome.shop`. |
| `localStorage` no disponible en modo privado o cuota llena. | Lectura/escritura envueltas en `try/catch`; el estado en memoria sigue funcionando durante la sesión. |
| Textos largos o varias monedas desbordan en 320 px. | `min-w-0`, `break-words`, listas con scroll vertical y pruebas de render con nombres largos y varias monedas. |
| Se agrega una llamada accidental al backend al ajustar cantidad o pulsar «Continuar la compra». | Las operaciones de cantidad son locales y el botón no tiene handler; pruebas con `fetch` espiado que verifican cero llamadas y cero navegación. |

## Verificación

- `npm test` (unitarios, lint y build de producción).
- `npm run coverage` y `npm run coverage:check` (mínimo 90 % de líneas).
- `npm run verify` como cierre completo.
- Comprobación manual en 320 px, tablet y escritorio:
  - Icono de carrito visible en todas las rutas; en móvil a la izquierda de la hamburguesa y en `sm+` junto a la izquierda del buscador; ambos iconos con tamaño `size-7`; badge con contador.
  - Alta desde detalle con cantidad seleccionada y desde la acción rápida de la tarjeta en catálogo global y de tienda; el producto cae en el carrito de su vendedor.
  - Persistencia al cerrar y reabrir la pestaña; vencimiento a las 2 horas desde la última edición; múltiples tiendas simultáneas sin mezclarse.
  - Vista global: badge con cantidad de carritos, sidebar derecho con previews por tienda, totales separados por moneda, clic navega a `/shop/{shopSlug}?cart=open`, `X` abre confirmación, cancelar conserva y confirmar elimina.
  - Dentro de tienda: badge con suma de unidades, ítems con nombre, cantidad, precio unitario y total de línea, `-`/`+` sin red, stock 0 bloquea alta/incremento, stock nulo ilimitado, `X` con confirmación, totales por moneda y «Continuar la compra» visible sin acción.
  - Modal de confirmación: foco inicial, Tab atrapado, Escape/clic fuera cancela, confirmar elimina, foco vuelve al cerrar y el sidebar de fondo no es interactuable.
  - Accesibilidad: navegación completa por teclado, nombres accesibles en español, foco visible, sin desbordes horizontales desde 320 px, tema de tienda aplicado en sidebar/modal/botón.
  - Sin llamadas a endpoints nuevos ni cambios en el comportamiento de búsqueda, paginación, agrupación, tema o sesión.

## Fuera de alcance

- Compra, creación de pedidos, reserva de stock, pagos, eventos RabbitMQ/Kafka o cualquier flujo transaccional.
- Endpoints nuevos o cambios en `fes-catalog-api`, `fes-account-api` u otros servicios.
- Cambios en `fes-order-api`, `fes-payment-api`, `fes-panel-api`, `fes-panel-web`, `fes-account-api`, `fes-catalog-api` ni `fes-infra`.
- Acción real, navegación o llamada de API desde «Continuar la compra».
- Sincronización entre dispositivos, cuentas o pestañas, o fusión de carritos con una cuenta.
- Actualización automática de precios o stock desde el backend una vez agregado el producto.
- Checkout, autenticación, Keycloak o flujos de negocio no descritos en la spec.
- Rediseño general del storefront, del header, del catálogo o del lenguaje visual.
- Cambios en `document.title`, favicon o búsqueda/paginación/agrupación existentes.
