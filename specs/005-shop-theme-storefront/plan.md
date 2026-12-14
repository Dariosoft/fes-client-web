# Plan 005 — Tema, logo y contexto de tienda en el storefront

> Plan técnico para `client-web` en la rama `005/feat-shop-theme-storefront`.
> Implementa `specs/005-shop-theme-storefront/spec.md` sin modificar `spec.md`.
> Este documento no crea código, pruebas ni commits; solo describe el desglose técnico.
> Respeta la arquitectura React 19 + Vite + TypeScript de `client-web` y reutiliza
> `Storefront`, `SellerShop`, `PublicationDetail`, `CatalogResults`, `Layout`,
> `ProductSearch`, `use-shop`, `use-publication-detail` y `catalog-location`.

## Objetivo técnico

Aplicar el tema (cinco colores) y el logo configurados por el vendedor solo cuando el
visitante navega el catálogo de una tienda o el detalle anidado de uno de sus productos,
mostrar la descripción de la tienda al pie de su catálogo y conservar el contexto de tienda
en el detalle anidado mediante el buscador y la acción «Volver al catálogo». Fuera de las
rutas de tienda, el storefront mantiene los colores, el SVG y el aspecto actuales.

El tema y el logo se derivan del contrato público de tienda (`GET /accounts/shops/{id}`),
se publican desde un ámbito de ruta de tienda hacia el `Layout` global y se aplican como
variables CSS sobre el contenedor raíz, de modo que header y componentes cambian sin
recargar el documento y se restauran al salir de la tienda. La validación de pertenencia de
la publicación, el respaldo visual ante fallos de tema o logo y el retorno por URL directa
quedan cerrados en este plan; no hay decisiones abiertas.

## Decisiones de arquitectura

| Decisión | Motivo | Regla aplicada / RF |
| --- | --- | --- |
| Ruta padre `shop/:sellerAccountId` con rutas hijas `index` (catálogo) y `publication/:id` (detalle anidado). | Conserva un único ámbito de tienda montado entre catálogo y detalle, evita parpadeo de tema y permite que el detalle anidado lea el tema desde la URL. | `struct-app-layer`, `bound-feature-scoped-routing`, `bound-feature-isolation`; RF-2, RF-11, RF-25, RF-29, RF-30 |
| Nuevo layout de ruta `views/ShopScope/ShopScope.tsx` que lee la tienda por `sellerAccountId`, publica el tema al `Layout` y entrega el estado de tienda a sus hijos por `Outlet context`. | El tema es global (header) pero depende de datos de la ruta de tienda; un solo punto de lectura evita duplicar `getPublicShop` y centraliza carga, error y reintento. | `fstate-lift-minimally`, `fquery-colocate-with-feature`, `fcomp-container-presentational`; RF-1, RF-2, RF-4, RF-10, RF-11, RF-52, RF-53, RF-54, RF-55 |
| `ShopScope` publica `{ shop, themeEnabled }`; el detalle anidado puede suprimir el tema cuando detecta que la publicación no pertenece a la tienda. | Permite tratar una URL manipulada como publicación no encontrada sin aplicar el tema de la tienda, sin romper el header ni el logo. | `bound-interface-contracts`, `fstate-lift-minimally`; RF-58, RF-59, RF-60 |
| El `Layout` aplica el tema derivado como variables CSS sobre su contenedor raíz y agrega tokens de header. | Las utilidades semánticas (`bg-card`, `border-border`, `text-primary`, `accent-primary`, `text-on-primary`, `text-on-accent`) ya consumen variables de `src/styles.css`; sobrescribirlas en un ancestro temática header y componentes sin tocar cada clase. | `fcomp-colocate-styles`, `bound-interface-contracts`; RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9 |
| Nueva utilidad `shared/lib/shop-theme/` para contraste WCAG, texto derivado y elección de color de marca. | La lógica pura de contraste se prueba aislada y se reutiliza tanto en catálogo como en detalle anidado. | `fcomp-single-responsibility`, `test-shared-utilities`; RF-47, RF-48, RF-49, RF-50, RF-51 |
| Promover las piezas presentacionales del detalle a `shared/components/PublicationDetailContent/`. | El detalle global y el anidado deben mostrar el mismo contenido; una vista no puede importar componentes privados de otra. | `struct-shared-layer`, `import-no-cross-feature`, `fcomp-single-responsibility`; RF-2, RF-31 |
| `ProductCard` construye el destino según el alcance: `/shop/:id/publication/:pubId` o `/publication/:pubId`. | El catálogo de tienda y el global comparten tarjeta; el alcance decide la ruta sin duplicar la tarjeta. | `fcomp-props-as-data-boundary`, `bound-feature-scoped-routing`; RF-27, RF-28 |
| Extender `CatalogLocation` con `sellerAccountId` opcional y `buildCatalogHref`/`readCatalogReturnState`, más `resolveBackHref`. | El contexto de retorno debe conservar tienda, término, página y tamaño sin romper el retorno global y con destino por defecto cuando no hay historial. | `bound-interface-contracts`, `import-unidirectional-flow`; RF-42, RF-43, RF-44, RF-45, RF-63 |
| `ProductSearch` reconoce tanto `/shop/:sellerAccountId` como `/shop/:sellerAccountId/publication/:id`. | El buscador vive en el `Layout`, fuera del `Outlet`, y debe mostrar la casilla de tienda también en el detalle anidado. | `bound-feature-scoped-routing`, `fstate-lift-minimally`; RF-33 a RF-41 |
| La descripción de tienda se renderiza en `SellerShop` como pie del catálogo, nunca en el detalle ni en rutas globales. | Cumple el cambio respecto de la spec 004 y mantiene la descripción fuera del contenido de publicación. | `fcomp-single-responsibility`; RF-18 a RF-24 |
| Sin librería nueva ni polling. | `AbortController` y claves de solicitud ya cubren carga, error, reintento y respuestas viejas. | `fstate-server-state-separation`; RF-10, RF-52, RF-53, RF-54, RF-55 |

## Contrato público y supuestos

- El contrato público de tienda se amplía según `account-api` spec 003: además de `name` y
  `description`, expone los cinco colores `headerBackground`, `headerBorder`, `primary`,
  `accent` y `componentBorder`, y el logo (ausente cuando no existe). El nombre exacto del
  campo del logo debe alinearse con el DTO público de `account-api`; en este plan se nombra
  como `logo` y el cliente valida `string | null`.
- Los cinco colores llegan en hexadecimal `#RRGGBB`. `account-api` devuelve valores por
  defecto cuando la tienda no tiene personalización, por lo que el storefront no inventa
  una segunda paleta: usa lo que devuelve el contrato o los tokens actuales cuando no hay
  tema aplicable.
- Un fallo de lectura del tema o del logo no inventa datos: el storefront degrada al
  aspecto actual (tokens base y `/favicon.svg`) y mantiene la página operativa. Un fallo de
  los datos de tienda que impide renderizar el catálogo conserva el estado de error y
  reintento definidos.
- El storefront no almacena, transforma ni sirve imágenes de logo: consume la URL pública
  provista por `account-api`.

**Cubre:** RF-10, RF-17, RF-54, RF-61, RF-62 y Requisitos no funcionales.

## Estructura objetivo

```text
src/app/
├── shared/
│   ├── api/
│   │   └── account/
│   │       ├── types.ts                              # PublicShop + cinco colores + logo
│   │       ├── constants.ts                          # sin cambios de rutas
│   │       └── get-public-shop/
│   │           ├── get-public-shop.ts                # valida tema y logo
│   │           └── get-public-shop.test.ts
│   ├── components/
│   │   ├── AccountSession/                           # existente
│   │   ├── CatalogResults/                           # existente; propaga sellerAccountId al enlace
│   │   │   └── ProductCard/ProductCard.tsx           # destino según alcance
│   │   └── PublicationDetailContent/                 # promovido desde views/PublicationDetail
│   │       ├── PublicationDetailContent.tsx
│   │       ├── PublicationDetailContent.test.tsx
│   │       ├── constants.ts                          # PUBLICATION_DETAIL_COPY
│   │       ├── PublicationGallery/                   # movido
│   │       ├── PublicationDetailStatus/              # movido
│   │       └── PublicationShop/                      # movido
│   ├── config/
│   │   ├── catalog-search.ts                         # existente
│   │   └── shop-chrome.ts                            # LayoutOutletContext + ShopOutletContext
│   └── lib/
│       ├── catalog-location/
│       │   ├── catalog-location.ts                   # + sellerAccountId + resolveBackHref
│       │   ├── catalog-location.test.ts
│       │   └── read-catalog-search.ts                # existente
│       └── shop-theme/
│           ├── shop-theme.ts                         # tema + variables CSS + marca
│           └── shop-theme.test.ts
└── views/
    ├── Layout/
    │   ├── Layout.tsx                                # tokens de header, logo y variables de tema
    │   ├── Layout.test.tsx
    │   └── ProductSearch/
    │       ├── ProductSearch.tsx                     # alcance tienda + detalle anidado
    │       └── ProductSearch.test.tsx
    ├── Storefront/                                   # existente (sin tema)
    ├── SellerShop/
    │   ├── SellerShop.tsx                            # estado desde ShopScope + descripción al pie
    │   ├── SellerShop.test.tsx
    │   ├── SellerShop.integration.test.tsx
    │   ├── constants.ts
    │   └── components/
    │       ├── ShopStatus/                           # existente
    │       └── ShopDescription/                      # nuevo pie de catálogo
    ├── ShopScope/
    │   ├── ShopScope.tsx                             # lectura única + tema + Outlet
    │   ├── ShopScope.test.tsx
    │   ├── ShopScope.integration.test.tsx
    │   └── hooks/
    │       └── use-shop/                             # movido desde views/SellerShop/hooks
    │           ├── use-shop.ts
    │           └── use-shop.test.tsx
    ├── ShopPublicationDetail/
    │   ├── ShopPublicationDetail.tsx                 # detalle anidado + pertenencia
    │   └── ShopPublicationDetail.test.tsx
    └── PublicationDetail/
        ├── PublicationDetail.tsx                     # detalle global, reusa contenido compartido
        └── PublicationDetail.test.tsx
```

Rutas en `src/app/routes.tsx`:

```tsx
createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Storefront /> },
      { path: 'publication/:id', element: <PublicationDetail /> },
      {
        path: 'shop/:sellerAccountId',
        element: <ShopScope />,
        children: [
          { index: true, element: <SellerShop /> },
          { path: 'publication/:id', element: <ShopPublicationDetail /> },
        ],
      },
    ],
  },
]);
```

**Cubre:** RF-2, RF-11, RF-25, RF-26, RF-29, RF-31.

## Ámbito de tienda `ShopScope`

`src/app/views/ShopScope/ShopScope.tsx` es un layout de ruta que envuelve el catálogo y el
detalle anidado de una misma tienda.

```ts
type ShopState =
  | { status: 'loading'; shop: null }
  | { status: 'not-found'; shop: null }
  | { status: 'error'; shop: null; error: Error }
  | { status: 'success'; shop: PublicShop };

type ShopChrome = {
  shop: PublicShop | null;
  themeEnabled: boolean;
};

type ShopOutletContext = {
  state: ShopState;
  retry: () => void;
  setThemeEnabled: (enabled: boolean) => void;
};
```

Comportamiento:

1. Lee `sellerAccountId` con `useParams` y llama `useShop(sellerAccountId)`.
2. Mantiene `themeEnabled` local con valor inicial `true` y lo reinicia a `true` cuando
   cambia `sellerAccountId`.
3. Obtiene `setShopChrome` del `Outlet context` de `Layout` y, en un efecto, publica
   `{ shop: state.status === 'success' ? state.shop : null, themeEnabled }`; el cleanup
   publica `{ shop: null, themeEnabled: true }`. Así el tema se aplica en cuanto la tienda
   se lee y se restaura al salir del ámbito.
4. Como el ámbito no se desmonta al pasar de `index` a `publication/:id`, el tema se
   mantiene entre catálogo y detalle; solo se limpia al salir de `/shop/...`.
5. Renderiza `<Outlet context={{ state, retry, setThemeEnabled }} />` sin bloquear a los
   hijos: el catálogo decide mostrar carga/error de tienda; el detalle anidado conserva su
   página operativa.
6. No modifica `document.title` ni el favicon.
7. No hay polling ni revalidación automática; `retry` vuelve a leer la tienda y su tema.
8. Si la tienda falla, `shop` se publica como `null`: el `Layout` cae a tokens base y SVG
   por defecto, y la página sigue operativa; el catálogo, además, muestra su estado de error
   con reintento.

`views/ShopScope/hooks/use-shop/` conserva la lógica actual de `useShop` (estados
`loading`/`not-found`/`error`/`success`, reintento, cancelación y clave por
`sellerAccountId` + intento) y se mueve desde `views/SellerShop/hooks/` para que la use el
ámbito. `SellerShop` deja de invocar `useShop` directamente y consume `ShopOutletContext`.

**Cubre:** RF-1, RF-2, RF-4, RF-10, RF-11, RF-29, RF-30, RF-52, RF-53, RF-54, RF-55,
RF-58, RF-59, RF-60, RF-61, RF-62.

## Tema de tienda y contraste

### Contrato y validación

`shared/api/account/types.ts` amplía `PublicShop`:

```ts
type PublicShop = {
  name: string;
  description: string | null;
  headerBackground: string;
  headerBorder: string;
  primary: string;
  accent: string;
  componentBorder: string;
  logo: string | null;
};
```

`get-public-shop` valida `name` no vacío, `description` string o `null`, los cinco colores
como hexadecimal `#RRGGBB` y el logo como string o `null`. `404`/`400` siguen devolviendo
`null`; red, `5xx`, JSON o forma inválidos siguen lanzando error. Los abortos se
propagan sin convertirse en estado de error.

**Cubre:** RF-10, RF-47, RF-50.

### Utilidad `shared/lib/shop-theme/`

Funciones puras y probadas:

```ts
type Rgb = { r: number; g: number; b: number };

function parseHexColor(value: string): Rgb | null;
function relativeLuminance(color: Rgb): number;
function contrastRatio(a: Rgb, b: Rgb): number;
function deriveReadableTextColor(background: string): string; // negro o blanco de mayor contraste
function selectBrandColor(primary: string, headerBackground: string): string;
function buildShopThemeVariables(shop: PublicShop): Record<string, string>;
```

Reglas:

- `deriveReadableTextColor` elige entre `#000000` y `#ffffff` el de mayor contraste sobre
  el fondo; la peor relación entre ambos extremos supera 4.5:1, por lo que el texto derivado
  cumple AA para texto normal.
- `selectBrandColor`: si `contrastRatio(primary, headerBackground) >= 4.5` usa `primary`;
  en caso contrario usa `deriveReadableTextColor(headerBackground)`.
- `buildShopThemeVariables` devuelve variables CSS para:
  `--color-header-bg` (`headerBackground`), `--color-header-border` (`headerBorder`),
  `--color-primary`, `--color-accent`, `--color-border` (`componentBorder`),
  `--color-brand` (resultado de `selectBrandColor`), `--color-on-header`
  (`deriveReadableTextColor(headerBackground)`), `--color-on-primary`
  (`deriveReadableTextColor(primary)`) y `--color-on-accent`
  (`deriveReadableTextColor(accent)`).
- Los colores de texto derivados nunca se persisten ni se envían a la API; son cálculo de
  presentación del storefront.

**Cubre:** RF-47, RF-48, RF-49, RF-50, RF-51.

### Tokens base y aplicación en `Layout`

`src/styles.css` agrega tokens con los valores actuales para conservar el aspecto fuera de
la tienda:

```css
--color-header-bg: #f8f6f3;      /* igual a card actual */
--color-header-border: #3f3a35;  /* igual a foreground actual */
--color-brand: #5b544e;          /* igual a primary actual */
--color-on-header: #3f3a35;      /* texto legible sobre header actual */
```

`Layout` mantiene el estado `chrome: ShopChrome` recibido por `Outlet context` y:

1. Deriva `themeVariables = chrome.shop !== null && chrome.themeEnabled
   ? buildShopThemeVariables(chrome.shop)
   : undefined`.
2. Aplica `style={themeVariables}` al contenedor raíz `div.min-h-dvh`, que contiene header y
   `<main>`. Al ser un ancestro, las variables afectan header y componentes sin recargar.
3. Al salir del ámbito de tienda, `ShopScope` publica `{ shop: null, themeEnabled: true }` y
   el estilo vuelve a `undefined`: se restauran los tokens actuales (RF-3, RF-4).
4. Cuando falla la lectura de la tienda o el tema, `chrome.shop` es `null` o
   `themeEnabled` es `false`: no se aplican variables de tema y se usan los tokens base
   (RF-61, RF-62).
5. El header pasa de `bg-card border-foreground` a `bg-header-bg border-header-border` y su
   texto base a `text-on-header`; la marca usa `text-brand` en lugar de `text-primary`.
6. `--color-primary` sigue alimentando `bg-primary`, `text-primary`, `accent-primary` y
   `hover:border-primary`; `--color-accent` alimenta `bg-accent` y el `accent-color` del
   checkbox; `--color-border` alimenta `border-border` de tarjetas, inputs y botones de
   componente. `--color-on-primary` y `--color-on-accent` alimentan el texto de los botones
   sobre esos fondos.
7. El checkbox de `ProductSearch` cambia de `accent-primary` a `accent-accent` para que RF-8
   lo tiña con el color de acento del tema.
8. No se sobrescriben `--color-background`, `--color-foreground`, `--color-card` ni
   `--color-muted`, para no rediseñar la estructura ni el lenguaje visual.

**Cubre:** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-47, RF-48, RF-49,
RF-50, RF-51, RF-61, RF-62.

## Header: logo y marca

`Layout` conserva el slot actual del SVG (`/favicon.svg`) junto al nombre y lo resuelve así:

1. Si `chrome.shop` es `null` o `chrome.shop.logo` es `null`, muestra
   `<img src="/favicon.svg" alt="" aria-hidden="true">`.
2. Si hay logo, muestra `<img src={chrome.shop.logo} alt="" aria-hidden="true">` en el mismo
   slot, con `object-contain`, tamaño acotado (`size-11`) y `min-w-0` para no deformarse ni
   desbordar; el `alt=""` y `aria-hidden` evitan duplicar el nombre que ya está al lado.
3. Si el logo dispara `onError`, un estado local marca el fallo y vuelve a `/favicon.svg`
   sin interrumpir la página; el estado se reinicia cuando cambia la URL del logo.
4. El nombre de la tienda sigue en el `<p>` truncable existente y usa `text-brand`; se
   mantiene visible aunque `themeEnabled` sea `false`, porque es identidad de la tienda y
   no parte de la paleta.
5. No se toca `document.title`, `index.html` ni el favicon del navegador.

**Cubre:** RF-13, RF-14, RF-15, RF-16, RF-17, RF-30, RF-61 y Requisitos no funcionales de
logo.

## Catálogo de tienda: descripción al pie

`views/SellerShop/components/ShopDescription/ShopDescription.tsx` es un componente
presentacional que recibe `description: string | null`.

- Se renderiza en `SellerShop` después de `CatalogResults`, solo cuando la tienda se leyó
  con éxito y `description` no es `null` ni queda vacía tras `trim()`.
- Usa un `<footer>` semántico, texto centrado, `break-words`/`min-w-0`, ancho contenido,
  `border-t-2 border-border` como divisor y espaciado interior reducido (`px-4 py-3`).
- No se renderiza en el detalle anidado ni en rutas globales; no se agrega al contenido de
  publicación.
- Textos de interfaz en español; no hay nuevas acciones ni edición.

**Cubre:** RF-18, RF-19, RF-20, RF-21, RF-22, RF-23, RF-24.

## Detalle: global y anidado

### Contenido compartido

Se promueven a `shared/components/PublicationDetailContent/` el contenido del detalle
(galería, nombre, precio, stock, descripción, bloque de tienda), `PublicationDetailStatus`
y `PUBLICATION_DETAIL_COPY`, hoy privados de `views/PublicationDetail`. El detalle global y
el anidado usan el mismo contenido, garantizando paridad visual y de datos.

**Cubre:** RF-2, RF-31.

### Detalle global `views/PublicationDetail/PublicationDetail.tsx`

- Se mantiene en `/publication/:id` y conserva su comportamiento actual: lee `id`, usa
  `usePublicationDetail(id)` con lectura de tienda para el bloque `PublicationShop`, muestra
  «Volver al catálogo» hacia el catálogo global y **no** publica tema ni logo al `Layout`.
- No muestra la descripción de la tienda ni la casilla «buscar dentro de esta tienda».
- `resolveBackHref` con alcance global (`sellerAccountId: null`) mantiene el destino global.

**Cubre:** RF-12, RF-23, RF-24, RF-26, RF-28, RF-38.

### Detalle anidado `views/ShopPublicationDetail/ShopPublicationDetail.tsx`

- Se monta como hija de `ShopScope` en `/shop/:sellerAccountId/publication/:id` y lee `id`
  y `sellerAccountId` de `useParams`.
- Obtiene `state`, `retry` y `setThemeEnabled` de tienda desde `ShopOutletContext`; no
  vuelve a pedir la tienda.
- Usa `usePublicationDetail(id, { withShop: false })` para leer solo la publicación y evitar
  una segunda lectura de tienda; el bloque `PublicationShop` usa la tienda del contexto.
- El tema y el logo ya los publicó `ShopScope`; por eso abrir, recargar o compartir la URL
  aplica el tema aunque no haya historial de navegación.
- Mantiene la marca del header con el nombre de la tienda vía `ShopScope`.
- Muestra el mismo contenido que el detalle global (RF-31) y reutiliza
  `PublicationDetailStatus` para `loading`, `not-found` y `error`.
- La acción «Volver al catálogo» se renderiza siempre, fuera del bloque de estado, de modo
  que sigue disponible durante carga, error y publicación no encontrada.
- Si la publicación no es visible, muestra `PublicationDetailStatus` en `not-found` dentro
  del contexto de tienda.
- La lectura de tienda en curso no bloquea el detalle: el detalle conserva su estado de
  carga de publicación.
- Si la lectura de tienda falla, el detalle sigue operativo y no se muestra el bloque de
  tienda (consistente con el detalle global); el header usa tokens base y SVG por defecto.

**Cubre:** RF-2, RF-11, RF-23, RF-25, RF-29, RF-30, RF-31, RF-32, RF-42, RF-46, RF-52,
RF-53, RF-55, RF-61, RF-62.

### Validación de pertenencia

- Cuando la publicación llega en `success`, el detalle compara
  `publication.sellerAccountId` con el `sellerAccountId` de la URL.
- Si coinciden, renderiza `PublicationDetailContent` y mantiene `themeEnabled` en `true`.
- Si no coinciden (URL manipulada, vieja o inconsistente), renderiza
  `PublicationDetailStatus` en `not-found`, no renderiza el contenido de publicación ni el
  bloque de tienda y llama `setThemeEnabled(false)` para que el `Layout` use los colores
  actuales; la marca y el logo de la tienda de la URL se mantienen porque son identidad, no
  tema.
- Un efecto restaura `setThemeEnabled(true)` al desmontar el detalle o al volver a una
  publicación válida, de modo que el tema no queda suprimido al navegar.
- La acción «Volver al catálogo» sigue disponible hacia `/shop/:sellerAccountId`.
- Si la publicación está en `loading`, `error` o `not-found`, no hay pertenencia que
  validar: se conserva el comportamiento de estado correspondiente.

**Cubre:** RF-58, RF-59, RF-60.

### Reintento de tienda en detalle anidado

- `ShopScope` expone `retry`; el detalle anidado lo usa para volver a leer tienda y tema.
- Para que la acción exista cuando solo falló la lectura de tienda, el detalle reutiliza
  `retry` del contexto y lo ofrece junto al estado de error de publicación cuando
  corresponde, sin renderizar el bloque de tienda.
- Un fallo de tienda no bloquea el detalle ni cambia la URL.

**Cubre:** RF-55.

## Buscador desde el detalle anidado

`views/Layout/ProductSearch/ProductSearch.tsx` amplía la detección de alcance:

1. Un helper local `readSellerAccountId(pathname)` intenta
   `/shop/:sellerAccountId/publication/:id` y luego `/shop/:sellerAccountId`; en rutas
   globales devuelve `null`.
2. `sellerAccountId !== null` muestra la casilla «Buscar solo dentro de esta tienda» con
   `accent-accent`, foco visible y área de al menos 44 px.
3. La casilla se inicializa marcada y se reinicia a marcada cuando cambia
   `sellerAccountId` (entrar a otra tienda), igual que hoy.
4. Al enviar con Enter o con la lupa:
   - normaliza el término con `normalizeCatalogSearchTerm` (trim y máximo 100);
   - lee `size` con `readCatalogSearch(searchParams)`;
   - construye `buildCatalogSearchParams({ name: term, page: 1, size })`;
   - con la casilla marcada navega a `/shop/${sellerAccountId}` (conserva tienda);
   - con la casilla desmarcada navega a `/` (alcance global).
5. Término vacío o solo espacios: no agrega `name`; el alcance activo se muestra sin filtro.
6. En el detalle global no hay `sellerAccountId`, por lo que no se muestra la casilla.

**Cubre:** RF-33, RF-34, RF-35, RF-36, RF-37, RF-38, RF-39, RF-40, RF-41, RF-56, RF-57.

## Navegación y contexto de retorno

### Tarjetas del catálogo

- `CatalogResults` recibe `sellerAccountId?` y construye
  `from = { sellerAccountId: sellerAccountId ?? null, name, page, size }`.
- `ProductCard` recibe `from`:
  - si `from.sellerAccountId` existe, enlaza a
    `/shop/${encodeURIComponent(sellerAccountId)}/publication/${encodeURIComponent(product.id)}`
    y pasa `state={{ from }}`;
  - si no existe, enlaza a `/publication/${product.id}` con `state={{ from }}`.
- Se conservan la activación por Espacio, el `aria-label` «Ver <nombre>» y el foco visible.
- No hay recarga completa: la navegación es interna de React Router.

**Cubre:** RF-27, RF-28, RF-44, RF-45 y Requisito no funcional de navegación sin recarga.

### «Volver al catálogo» del detalle anidado

- `shared/lib/catalog-location/catalog-location.ts` amplía `CatalogLocation` con
  `sellerAccountId: string | null`, y `buildCatalogHref` devuelve:
  - `/shop/:sellerAccountId` (sin query) cuando el alcance es tienda y los valores son los
    por defecto;
  - `/shop/:sellerAccountId?name&page&size` cuando el alcance es tienda y hay valores que
    conservar;
  - `/` o `/?...` cuando el alcance es global.
- `readCatalogReturnState` valida `sellerAccountId` (string no vacío o `null`) además de
  `name/page/size`.
- Se agrega `resolveBackHref(from, sellerAccountId)`:
  - si `from` es válido, devuelve `buildCatalogHref(from)` para conservar tienda, término,
    página y tamaño;
  - si no hay historial, devuelve
    `buildCatalogHref({ sellerAccountId, name: '', page: 1, size: CATALOG_PAGE_SIZE })`, que
    resuelve a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término.
- El detalle anidado lee `location.state.from` y usa `resolveBackHref(from, sellerAccountId)`;
  el detalle global usa `resolveBackHref(from, null)`.
- La acción se renderiza siempre y es accesible por teclado con foco visible.

**Cubre:** RF-42, RF-43, RF-44, RF-45, RF-46, RF-63.

## Contrato HTTP/JSON

### `account-api`

```http
GET {VITE_API_BASE_URL}/accounts/shops/{sellerAccountId}
Accept: application/json
credentials: omit
```

Respuesta `200` (forma esperada según `account-api` spec 003):

```json
{
  "name": "Bazar del Sur",
  "description": "Artículos para el hogar.",
  "headerBackground": "#f8f6f3",
  "headerBorder": "#3f3a35",
  "primary": "#5b544e",
  "accent": "#bd7228",
  "componentBorder": "#d9d3cd",
  "logo": "https://cdn.friendly-e-shop.test/shops/seller-1/logo.webp"
}
```

- `200`: tienda con nombre, descripción, cinco colores y logo (o `null`).
- `404`/`400`: cliente devuelve `null`; el catálogo conserva su redirección a `/` y el
  detalle anidado mantiene la página operativa sin bloque de tienda.
- Red, `5xx`, JSON inválido, forma inválida o color fuera de `#RRGGBB`: error de lectura de
  tienda; el catálogo mantiene su estado de error y reintento, el detalle anidado sigue
  operativo sin bloque de tienda y con tokens base.
- El logo se consume como URL absoluta provista por `account-api`; el storefront no
  transforma ni almacena imágenes. Si la URL falla al cargar en el navegador, el header
  vuelve a `/favicon.svg`.

**Cubre:** RF-10, RF-13, RF-17, RF-50, RF-54, RF-61, RF-62.

### `catalog-api`

El detalle anidado reutiliza `GET /catalog/publication/{id}` sin cambios de contrato. El
catálogo de tienda reutiliza `GET /catalog/publication?sellerAccountId=...&name=...&page=...&size=...`.
No se agregan filtros, orden ni cálculo de resultados en el navegador. La pertenencia de la
publicación se valida comparando `publication.sellerAccountId` con el `sellerAccountId` de
la URL, sin una consulta adicional.

**Cubre:** RF-25, RF-26, RF-31, RF-32, RF-58.

## Estados y mensajes

| Estado | Condición | Render |
| --- | --- | --- |
| Tienda cargando | `ShopScope` en `loading` | Header con tokens actuales y SVG por defecto; catálogo con `ShopStatus` «Cargando tienda…»; detalle anidado conserva carga de publicación. |
| Tienda no encontrada | `ShopScope` en `not-found` | Catálogo: `<Navigate to="/" replace />` como hoy; detalle anidado: página operativa sin bloque de tienda y tokens base. |
| Tienda con error | `ShopScope` en `error` | Header con tokens actuales y SVG por defecto; catálogo: `ShopStatus` de error con «Reintentar»; detalle anidado: operativo sin bloque de tienda, reintento disponible. |
| Detalle anidado cargando | publicación en `loading` | `PublicationDetailStatus` carga + «Volver al catálogo» visible; tema de la tienda si ya se leyó. |
| Detalle anidado no encontrado | publicación `not-found` | `PublicationDetailStatus` not-found + «Volver al catálogo» visible. |
| Detalle anidado con error | publicación `error` | `PublicationDetailStatus` error + reintento + «Volver al catálogo» visible. |
| Publicación de otro vendedor | publicación `success` con `sellerAccountId` distinto | `PublicationDetailStatus` not-found + «Volver al catálogo» visible; tema de la tienda suprimido; marca y logo de la URL se mantienen. |
| Catálogo de tienda con descripción | tienda `success` y `description` no vacía | `CatalogResults` + `ShopDescription` centrada con divisor y espaciado reducido. |
| Catálogo de tienda sin descripción | tienda `success` y `description` nula/vacía | Solo `CatalogResults`, sin pie. |
| Rutas globales | sin ámbito de tienda | Tokens actuales, SVG actual, sin descripción ni casilla de tienda. |

Las copias de tienda permanecen en `views/SellerShop/constants.ts` y
`views/ShopPublicationDetail/` según corresponda; las copias del detalle pasan a
`shared/components/PublicationDetailContent/constants.ts`. Todo texto visible en español.

**Cubre:** RF-3, RF-12, RF-16, RF-17, RF-22, RF-23, RF-24, RF-32, RF-46, RF-52, RF-53,
RF-54, RF-59, RF-60, RF-61.

## Accesibilidad, responsive y rendimiento

- HTML semántico: `header`, `main`, `footer` del catálogo, `section`, listas y enlaces.
- La casilla de tienda tiene `<label>` asociada, foco visible y área mínima de 44 px.
- «Volver al catálogo» y el reintento son accesibles por teclado, con foco visible y área de
  44 px; el reintento de tienda anuncia estado con `role`.
- El logo no duplica el nombre para lectores de pantalla (`alt=""`, `aria-hidden`) y no se
  deforma ni desborda desde 320 px.
- La descripción larga se ajusta al ancho y no desborda desde 320 px.
- El tema se aplica con variables CSS en un ancestro; no hay recarga completa ni parpadeo
  entre catálogo y detalle porque `ShopScope` no se desmonta entre hijos.
- Una lectura de tienda por ámbito y una de publicaciones por combinación de vendedor,
  búsqueda, página y tamaño; sin N+1 ni polling.
- Imports directos, sin barrels nuevos ni componentes definidos dentro de componentes.
- Solo se usa `VITE_API_BASE_URL`; no se agregan secretos ni telemetría.
- No se modifica `document.title` ni el favicon en ningún flujo.

**Cubre:** Requisitos no funcionales y RF-13, RF-16, RF-17, RF-19, RF-30, RF-39, RF-46,
RF-51.

## Estrategia de pruebas

| Nivel | Archivos | Qué verifica |
| --- | --- | --- |
| Cliente de tienda | `get-public-shop.test.ts` | URL, `credentials: 'omit'`, 200 con cinco colores y logo, logo `null`, `404`/`400` → `null`, 5xx, JSON/forma inválida, hex inválido y aborto. |
| Contraste/tema | `shop-theme.test.ts` | Luminancia, ratio, texto derivado ≥ 4.5:1, elección de marca con y sin 4.5:1, variables CSS esperadas. |
| Contexto de retorno | `catalog-location.test.ts` | `sellerAccountId` opcional, href a tienda/global, lectura de `state.from`, valores inválidos y `resolveBackHref` con y sin historial. |
| Ámbito de tienda | `ShopScope.test.tsx` | Lectura por `sellerAccountId`, publicación de `shop` y `themeEnabled` al `Layout`, limpieza al desmontar, `retry`, abortos y respuestas viejas. |
| Hook de tienda | `use-shop.test.tsx` | `loading → success`, `null → not-found`, error, reintento recuperado, aborto y clave por intento. |
| Layout | `Layout.test.tsx` | Tokens base fuera de tienda; variables de tema aplicadas con tienda; tema suprimido con `themeEnabled: false`; logo presente/ausente/error; marca por contraste; `document.title` y favicon intactos. |
| Buscador | `ProductSearch.test.tsx` | Casilla visible en catálogo y detalle anidado; ausente en global; marcada por defecto; marcada conserva tienda; desmarcada va a `/`; término vacío, límite 100, Enter y lupa; `size` conservado; reinicio al cambiar de tienda. |
| Catálogo | `SellerShop.test.tsx` / `SellerShop.integration.test.tsx` | Estado desde `ShopScope`, error con reintento, pie de descripción con/sin texto, ausencia de descripción fuera de tienda, `document.title` intacto. |
| Tarjeta | `ProductCard.test.tsx` | Enlace anidado con `sellerAccountId` y `state.from`; enlace global sin tienda; activación por Espacio y accesibilidad. |
| Detalle compartido | `PublicationDetailContent.test.tsx` | Mismo contenido en ambos modos; descripción de tienda no aparece. |
| Detalle anidado | `ShopPublicationDetail.test.tsx` | Carga/error/not-found con «Volver al catálogo»; tema desde ámbito; pertenencia válida e inválida; supresión de tema en no pertenencia; sin descripción de tienda; retorno con `from` y sin `from`. |
| Detalle global | `PublicationDetail.test.tsx` | Sigue en `/publication/:id`; sin casilla de tienda, sin tema, sin descripción de tienda. |
| Integración | `ShopScope.integration.test.tsx` | Catálogo → detalle anidado conserva tema y marca; recarga/directo aplica tema; salir a global restaura; búsqueda marcada/desmarcada; descripción al pie; URL de otro vendedor → no encontrada sin tema; fallo de tema/logo → respaldo; URL directa → retorno con defaults. |
| Accesibilidad | Pruebas de componentes | Roles, nombres accesibles, foco visible, área mínima y anuncios de estado. |

- Se actualizan pruebas existentes de `Layout`, `ProductSearch`, `SellerShop`,
  `PublicationDetail`, `ProductCard`, `CatalogResults` y `catalog-location` por el nuevo
  contexto de tienda y las rutas de import.
- Se mantienen strings esperados explícitos en pruebas de contrato.
- Cobertura mínima del repo: 90 % de líneas (`npm run coverage:check`).
- Cierre con `npm run verify` (lint, cobertura con umbral y build de producción).

**Cubre:** Criterios de finalización y Requisitos no funcionales.

## Trazabilidad de RF

| RF | Cobertura técnica |
| --- | --- |
| RF-1 | `ShopScope` publica la tienda; `Layout` aplica `--color-header-*`, `--color-primary`, `--color-accent` y `--color-border` en el catálogo de tienda. |
| RF-2 | Las mismas variables se aplican en el detalle anidado porque `ShopScope` envuelve ambas rutas. |
| RF-3 | Fuera de `/shop/...` `shop` es `null`; `Layout` no aplica variables y usa los tokens actuales. |
| RF-4 | `ShopScope` limpia `{ shop: null, themeEnabled: true }` en el cleanup al salir del ámbito; entre catálogo y detalle no se desmonta. |
| RF-5 | `--color-header-bg` = `headerBackground` y el header usa `bg-header-bg`. |
| RF-6 | `--color-header-border` = `headerBorder` y el header usa `border-header-border`. |
| RF-7 | `--color-primary` = `primary`; marca con `text-brand` y acentos primarios con las utilidades existentes. |
| RF-8 | `--color-accent` = `accent`; botones de acento y checkbox con `accent-accent` y texto `on-accent` derivado. |
| RF-9 | `--color-border` = `componentBorder`; tarjetas, inputs y botones de componente consumen `border-border`. |
| RF-10 | `get-public-shop` y `PublicShop` incorporan nombre, descripción, cinco colores y logo por identificador público. |
| RF-11 | Las rutas anidadas leen `sellerAccountId` con `useParams`; `ShopScope` aplica el tema al montar, recargar o abrir directo. |
| RF-12 | `PublicationDetail` global y `Storefront` no publican chrome de tienda (`shop` `null`); no hay tema en rutas globales. |
| RF-13 | `Layout` muestra `shop.logo` junto al nombre cuando existe. |
| RF-14 | El logo ocupa el slot del SVG del header, no otro lugar. |
| RF-15 | No se modifica `document.title`, `index.html` ni favicon. |
| RF-16 | Logo `null` mantiene `/favicon.svg`. |
| RF-17 | `onError` del logo vuelve a `/favicon.svg` sin interrumpir la página. |
| RF-18 | `SellerShop` renderiza `ShopDescription` al pie cuando hay descripción y tienda leída. |
| RF-19 | `ShopDescription` usa `text-center`. |
| RF-20 | `ShopDescription` usa `border-t-2 border-border`. |
| RF-21 | `ShopDescription` usa `px-4 py-3` (espaciado reducido). |
| RF-22 | `ShopDescription` no se renderiza si la descripción es `null` o vacía. |
| RF-23 | El detalle anidado usa `PublicationDetailContent` sin pie de descripción de tienda. |
| RF-24 | `ShopDescription` solo existe en `SellerShop`; no en rutas globales. |
| RF-25 | Ruta hija `shop/:sellerAccountId/publication/:id`. |
| RF-26 | Se conserva la ruta `publication/:id`. |
| RF-27 | `ProductCard` enlaza al detalle anidado cuando `from.sellerAccountId` existe. |
| RF-28 | `ProductCard` sin `sellerAccountId` enlaza al detalle global. |
| RF-29 | `ShopScope` y `ShopPublicationDetail` leen la URL; abrir, recargar y compartir aplican el tema de la tienda. |
| RF-30 | `ShopScope` publica el nombre de la tienda al `Layout` también en el detalle anidado. |
| RF-31 | Detalle global y anidado comparten `PublicationDetailContent`. |
| RF-32 | `ShopPublicationDetail` mapea publicación no visible a `PublicationDetailStatus` not-found dentro del ámbito de tienda. |
| RF-33 | `ProductSearch` detecta la ruta anidada y muestra la casilla junto al buscador. |
| RF-34 | La casilla se inicializa marcada y se reinicia al cambiar `sellerAccountId`. |
| RF-35 | Envío marcado navega a `/shop/:sellerAccountId` con `name`. |
| RF-36 | El envío marcado conserva `sellerAccountId` en la ruta del catálogo. |
| RF-37 | Envío desmarcado navega a `/?name=...`. |
| RF-38 | Sin `sellerAccountId` (detalle global) no se muestra la casilla. |
| RF-39 | El envío ocurre por submit del formulario, disparado por Enter y por la lupa. |
| RF-40 | `normalizeCatalogSearchTerm` convierte vacío/espacios en término vacío y omite `name`. |
| RF-41 | `maxLength` 100 y `normalizeCatalogSearchTerm` recortan a 100 antes de aplicar. |
| RF-42 | `ShopPublicationDetail` renderiza «Volver al catálogo» siempre. |
| RF-43 | `buildCatalogHref` con alcance tienda apunta al catálogo de esa tienda. |
| RF-44 | El href incluye `sellerAccountId` del ámbito o del `state.from`. |
| RF-45 | `state.from` conserva `sellerAccountId`, término, página y tamaño al venir del catálogo de tienda. |
| RF-46 | El enlace de vuelta se renderiza fuera de los estados de carga/error/not-found. |
| RF-47 | `deriveReadableTextColor` elige el texto de mayor contraste para cada fondo del tema. |
| RF-48 | `selectBrandColor` usa `primary` cuando el contraste con `headerBackground` alcanza 4.5:1. |
| RF-49 | `selectBrandColor` usa el texto derivado cuando `primary` no alcanza 4.5:1. |
| RF-50 | `--color-on-header`, `--color-on-primary` y `--color-on-accent` derivados garantizan 4.5:1. |
| RF-51 | Las variables derivadas se aplican por igual en catálogo y detalle al estar en el mismo `Layout`. |
| RF-52 | `ShopScope` no bloquea al hijo; el detalle anidado conserva su `PublicationDetailStatus` de carga mientras la tienda carga. |
| RF-53 | En error de tienda, `ShopPublicationDetail` sigue operativo, no renderiza el bloque de tienda y usa tokens base. |
| RF-54 | `SellerShop` en error de tienda que impide el catálogo muestra `ShopStatus` de error con reintento. |
| RF-55 | `ShopScope.retry` vuelve a leer tienda y tema desde catálogo o detalle anidado. |
| RF-56 | `ProductSearch` lee `size` con `readCatalogSearch` y lo conserva en la ruta del alcance elegido. |
| RF-57 | `buildCatalogSearchParams({ name: term, page: 1, size })` refleja término, página 1 y tamaño activo. |
| RF-58 | `ShopPublicationDetail` compara `publication.sellerAccountId` con el `sellerAccountId` de la URL. |
| RF-59 | Si la comparación no coincide, el detalle muestra `PublicationDetailStatus` en `not-found`. |
| RF-60 | Si la comparación no coincide, `setThemeEnabled(false)` hace que `Layout` use los colores actuales. |
| RF-61 | `shop === null` o `themeEnabled === false` desactivan las variables de tema; el logo ausente/fallido vuelve a `/favicon.svg`. |
| RF-62 | `ShopScope`, `Layout` y el detalle anidado no bloquean la página ante fallo de tema o logo. |
| RF-63 | `resolveBackHref(null, sellerAccountId)` resuelve a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término. |

**Cobertura de RF:** 63/63. No se detectan RF sin cobertura técnica ni decisiones abiertas.

## Decisiones antes abiertas y su impacto

| Decisión | Puntos del plan afectados | RF | Resolución incorporada |
| --- | --- | --- | --- |
| Publicación de otro vendedor en la URL anidada | `ShopPublicationDetail`, comparación de pertenencia, supresión de tema, `ShopScope.themeEnabled`, `Layout` | RF-58, RF-59, RF-60 | Se valida la pertenencia; si no coincide se trata como publicación no encontrada y se suprime el tema de la tienda. |
| Fallo de lectura de tienda o logo en ruta de tienda | `ShopScope` en error, `Layout` con tokens base, logo `onError`, reintento de catálogo | RF-17, RF-53, RF-54, RF-61, RF-62 | Se usa el aspecto actual (colores actuales y SVG por defecto) y la página sigue operativa; el fallo de datos que impide el catálogo mantiene error con reintento. |
| Entrada directa al detalle anidado sin historial | `resolveBackHref`, `catalog-location`, `ShopPublicationDetail` | RF-42, RF-43, RF-44, RF-45, RF-46, RF-63 | «Volver al catálogo» lleva a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término. |

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Parpadeo de tema al pasar de catálogo a detalle anidado. | `ShopScope` es padre de ambas rutas y no se desmonta entre ellas; el tema se publica una vez por ámbito. |
| Duplicar la lectura de tienda entre catálogo y detalle. | `ShopScope` hace una sola lectura; los hijos consumen `ShopOutletContext`; el detalle usa `usePublicationDetail` con `withShop: false`. |
| Aplicar el tema de una tienda a una publicación de otro vendedor. | `ShopPublicationDetail` valida pertenencia y llama `setThemeEnabled(false)` al detectar la inconsistencia. |
| Cambiar el aspecto global al introducir tokens de header. | Los tokens nuevos nacen con los valores actuales (`card`, `foreground` y `primary`) y solo se sobrescriben dentro del ámbito de tienda con tema activo. |
| El logo deforma o desborda el header en 320 px. | `object-contain`, `size-11`, `min-w-0` y truncado del nombre; verificación móvil y de escritorio. |
| Contraste insuficiente del texto derivado. | `deriveReadableTextColor` elige entre negro y blanco, cuyo mejor contraste siempre supera 4.5:1; pruebas con pares problemáticos. |
| `primary` no alcanza contraste sobre `headerBackground`. | `selectBrandColor` cae al texto derivado por contraste (RF-49). |
| Respuestas fuera de orden al cambiar de tienda. | `useShop` conserva clave por `sellerAccountId` + intento y `AbortController`; `ShopScope` no expone respuestas viejas. |
| Romper el retorno global al extender `CatalogLocation`. | `sellerAccountId` es opcional; sin tienda `buildCatalogHref` mantiene `/` o `/?...` y se actualizan las pruebas existentes. |
| Romper el detalle global al compartir contenido. | Se mueve sin cambios de comportamiento; `PublicationDetail` global no publica tema y conserva sus pruebas. |
| Deriva entre el contrato de `account-api` y la validación estricta. | Validar exactamente las formas acordadas y dejar el nombre del campo de logo alineado al DTO público antes de implementar. |
| La casilla de tienda no aparece en el detalle anidado. | `readSellerAccountId` cubre explícitamente `/shop/:id/publication/:pubId`. |
| Cobertura insuficiente por ramas de error, pertenencia y contraste. | Pruebas directas de cliente, `shop-theme`, `ShopScope`, `Layout`, `ProductSearch`, detalle anidado, descripción y retorno. |

## Verificación

- `npm test` (unitarios, lint y build de producción).
- `npm run coverage` y `npm run coverage:check` (mínimo 90 % de líneas).
- `npm run verify` como cierre completo.
- Comprobación manual en 320 px, tablet y escritorio:
  - Catálogo de tienda: cinco colores en header y bordes, logo junto al nombre, descripción
    centrada al pie con divisor y espaciado reducido.
  - Catálogo global: colores, SVG y aspecto actuales; sin descripción de tienda.
  - Detalle desde catálogo de tienda: abre `/shop/:sellerAccountId/publication/:id` con
    tema, logo, marca de tienda y «buscar dentro de esta tienda» marcada por defecto.
  - Recarga y apertura directa de la URL anidada: el tema y el logo se aplican.
  - «Volver al catálogo» desde el detalle anidado conserva `sellerAccountId`, término,
    página y tamaño cuando se llegó desde el catálogo de tienda.
  - URL anidada con publicación de otro vendedor: estado no encontrado, sin tema de la
    tienda y con «Volver al catálogo» disponible.
  - URL directa al detalle anidado sin historial: «Volver al catálogo» lleva al catálogo de
    la tienda con página 1, tamaño por defecto y sin término.
  - Buscador marcado busca en la tienda; desmarcado navega al catálogo global; Enter y
    lupa; término vacío; término de 100 caracteres; `size` conservado.
  - Detalle global: sin casilla de tienda, sin tema y sin descripción de tienda.
  - Publicación no visible en detalle anidado: estado no encontrado con «Volver al catálogo».
  - Fallo de lectura de tienda: catálogo con error y reintento; detalle anidado operativo sin
    bloque de tienda; reintento disponible.
  - Fallo de lectura de tema o logo: colores actuales y `/favicon.svg`, página operativa.
  - Logo ausente y logo que no carga: se mantiene `/favicon.svg`; título de pestaña y
    favicon sin cambios.
- Navegación por teclado y foco visible en buscador, checkbox, lupa, «Volver al catálogo»,
  reintento, paginación y selector de tamaño.
- Confirmar que el header y `AccountSession` siguen operativos.

## Fuera de alcance

- Almacenar la tienda, sus colores o sus imágenes en el storefront.
- Calcular, filtrar o validar resultados de catálogo.
- Configurar, editar, subir o eliminar el tema, el logo o la descripción desde el storefront.
- Modificar `fes-account-api`, `fes-panel-web`, `fes-panel-api` o `fes-infra`.
- Implementar la lectura de tiendas, el almacenamiento de imágenes o la validación de
  vendedores (responsabilidad de `account-api`).
- Cambiar `document.title`, el favicon o el título de la pestaña.
- Usar el logo como imagen de pestaña o de marcador.
- Rediseño general del storefront, del header, de las tarjetas o del lenguaje visual.
- Agregar colores, tokens o campos de tienda distintos de los definidos en el contrato.
- Precargar, sincronizar o actualizar en vivo el tema, el logo o la descripción.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Autenticación, Keycloak u otros flujos de negocio no descritos en esta spec.
