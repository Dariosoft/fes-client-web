# Plan 004 — Página pública de la tienda del vendedor

Plan técnico para `client-web` en la rama `004/feat-seller-shop-page`. Implementa `specs/004-seller-shop-page/spec.md` sin modificar manifiestos ni agregar dependencias. Consume los contratos públicos `GET /catalog/publication` con `sellerAccountId`, `name`, `page` y `size`, y `GET /accounts/shops/{sellerAccountId}`. No modifica `fes-catalog-api`, `fes-account-api` ni `fes-panel-api`.

## Objetivo técnico

Agregar la ruta SPA `/shop/:sellerAccountId` bajo el `Layout` existente y reutilizar el chrome del storefront: header, marca, buscador, `AccountSession` y grilla de publicaciones. En esa ruta la marca visible del header pasa a mostrar el nombre de la tienda; el `document.title` no cambia. El buscador del header incorpora la casilla «Buscar dentro de esta tienda», visible solo en la ruta de tienda y marcada por defecto. La grilla se lee con `sellerAccountId` más los parámetros `name`, `page` y `size`; al desmarcar la casilla y buscar, se navega al catálogo global `/` reflejando `name`, `page` y `size`. Si el vendedor no existe, el identificador es inválido o no tiene tienda configurada, se redirige a `/`. Si la lectura de la tienda falla por red o servicio, la página permanece con un estado de error y reintento. La descripción se solicita y conserva, pero no se muestra.

## Decisiones de arquitectura

| Decisión | Motivo | Regla aplicada / RF |
| --- | --- | --- |
| Ruta hija `shop/:sellerAccountId` dentro del `Layout`. | Conserva header, marca, buscador y `AccountSession` sin duplicarlos; el cambio de vista ocurre en `<Outlet />`. | `struct-app-layer`, `bound-feature-isolation`; RF-2, RF-8, RF-29, RF-31 |
| La tienda es una vista propia en `views/SellerShop/`. | Evita acoplar `Storefront` con la tienda y respeta `import-no-cross-feature`. | `import-no-cross-feature`, `struct-feature-self-contained` |
| Se extrae `CatalogResults` a `shared/components/CatalogResults/` y `Storefront` pasa a usarlo. | La tienda y el catálogo comparten toolbar, paginación, tarjetas, grilla y estados; una vista no puede importar la implementación privada de otra. | `struct-shared-layer`, `import-no-cross-feature`, `fcomp-single-responsibility`; RF-8, RF-9, RF-10, RF-19, RF-20, RF-22 a RF-26, RF-33, RF-34 |
| `readCatalogSearch` se promueve a `shared/lib/catalog-location/`. | El header, el catálogo y la tienda comparten la lectura y canonicalización de `name`, `page` y `size`. | `bound-interface-contracts`, `import-unidirectional-flow`; RF-17, RF-18, RF-19, RF-20, RF-32, RF-33 |
| `getPublications` acepta `sellerAccountId` opcional y lo envía solo cuando existe. | El filtrado por vendedor es responsabilidad de `catalog-api`; la UI solo transporta el parámetro público. | `fquery-single-responsibility`, `fquery-colocate-with-feature`; RF-4, RF-8, RF-14, RF-15 |
| `usePublications` se mueve junto a `CatalogResults` y recibe `sellerAccountId`. | El hook queda colocado con su único consumidor y su clave de solicitud incluye el vendedor, la búsqueda, la página y el tamaño. | `fquery-colocate-with-feature`, `fquery-feature-scoped-keys`; RF-14, RF-19, RF-20, RF-22, RF-25, RF-26 |
| El nombre de la tienda se eleva al `Layout` mediante `Outlet context`. | El header es global y la marca depende de datos asíncronos de la vista; el `Layout` no debe volver a consultar la tienda. | `fstate-lift-minimally`, `fcomp-container-presentational`; RF-4, RF-5, RF-31 |
| El buscador del header detecta la ruta de tienda con `matchPath('/shop/:sellerAccountId')`. | El `ProductSearch` vive en el `Layout`, fuera del `Outlet`, y no recibe los params de la ruta hija; la ruta es la fuente de verdad del alcance. | `bound-feature-scoped-routing`, `fstate-lift-minimally`; RF-11 a RF-18, RF-32, RF-37 |
| La casilla vive en `ProductSearch` como estado local, se inicializa marcada y se resetea al cambiar de tienda. | Es una preferencia efímera de la búsqueda, no estado global; al salir de la ruta de tienda se oculta. | `fstate-lift-minimally`, `fstate-reset-on-unmount`; RF-11, RF-12, RF-13 |
| `PublicationShop` pasa a ser un `<Link>` a la tienda. | La entrada a la tienda debe ser navegable, compartible y accesible por teclado; un botón requeriría navegación imperativa. | `nav-hierarchy`, `fcomp-props-as-data-boundary`; RF-1, RF-2 |
| La lectura de tienda distingue «inexistente» de «fallo de lectura». | `404`/identificador inválido redirige a `/`; red, `5xx` o JSON inválido mantienen la página con error y reintento. | `fcomp-error-boundaries`, `bound-interface-contracts`; RF-27, RF-28, RF-35, RF-36 |
| La grilla de la tienda se monta recién cuando la tienda se leyó con éxito. | Evita consultar publicaciones para vendedores inexistentes y separa el estado de tienda del estado de publicaciones. | `fquery-single-responsibility`, `bound-minimize-shared-state`; RF-21, RF-22, RF-27, RF-28 |
| Sin librería de consultas nueva ni polling. | No hay dependencia instalada; `AbortController` y clave de solicitud cubren carga, error, reintento y respuestas viejas. La spec prohíbe actualización automática en vivo. | `fstate-server-state-separation`; RF-21 a RF-26, RF-35, RF-36 |
| No se modifica `document.title`. | Solo cambia el texto visible de la marca; el título de la pestaña es independiente. | Requisito no funcional; RF-6 |

## Estructura objetivo

```text
src/app/
├── shared/
│   ├── api/
│   │   ├── catalog/
│   │   │   ├── constants.ts                         # + CATALOG_QUERY_PARAMS.sellerAccountId
│   │   │   ├── types.ts                             # sin cambios de forma
│   │   │   └── get-publications/
│   │   │       ├── get-publications.ts              # + sellerAccountId opcional
│   │   │       └── get-publications.test.ts
│   │   └── account/
│   │       ├── constants.ts                         # ACCOUNT_PATHS.publicShop existente
│   │       ├── types.ts                             # PublicShop existente
│   │       └── get-public-shop/
│   │           ├── get-public-shop.ts               # 404/400 → null; resto error
│   │           └── get-public-shop.test.ts
│   ├── components/
│   │   ├── AccountSession/                          # existente
│   │   ├── ProductImageCarousel/                    # existente
│   │   └── CatalogResults/                          # promovido desde views/Storefront
│   │       ├── CatalogResults.tsx
│   │       ├── CatalogResults.test.tsx
│   │       ├── constants.ts                         # copias genéricas de grilla
│   │       ├── hooks/
│   │       │   └── use-publications/
│   │       │       ├── use-publications.ts
│   │       │       └── use-publications.test.tsx
│   │       ├── ProductCard/
│   │       │   ├── ProductCard.tsx
│   │       │   └── ProductCard.test.tsx
│   │       ├── ProductGrid/
│   │       │   ├── ProductGrid.tsx
│   │       │   └── ProductGrid.test.tsx
│   │       ├── ProductGridPagination/
│   │       │   ├── ProductGridPagination.tsx
│   │       │   └── ProductGridPagination.test.tsx
│   │       ├── ProductPageSize/
│   │       │   ├── ProductPageSize.tsx
│   │       │   └── ProductPageSize.test.tsx
│   │       ├── CatalogToolbar/
│   │       │   └── CatalogToolbar.tsx
│   │       └── ProductGridStatus/
│   │           ├── ProductGridStatus.tsx
│   │           └── ProductGridStatus.test.tsx
│   ├── config/
│   │   ├── api-base-url.ts                          # existente
│   │   ├── catalog-search.ts                        # existente
│   │   └── shop-chrome.ts                           # + LayoutOutletContext
│   └── lib/
│       ├── format-price/                            # existente
│       └── catalog-location/
│           ├── catalog-location.ts                  # existente
│           ├── catalog-location.test.ts             # existente
│           ├── read-catalog-search.ts               # promovido desde views/Storefront/lib
│           └── read-catalog-search.test.ts
└── views/
    ├── Layout/
    │   ├── Layout.tsx                               # marca desde Outlet context
    │   ├── Layout.test.tsx
    │   └── ProductSearch/
    │       ├── ProductSearch.tsx                    # casilla de tienda + navegación por alcance
    │       └── ProductSearch.test.tsx
    ├── Storefront/
    │   ├── Storefront.tsx                           # usa CatalogResults
    │   ├── Storefront.test.tsx
    │   └── constants.ts                             # etiqueta + estado vacío del catálogo
    ├── SellerShop/
    │   ├── SellerShop.tsx
    │   ├── SellerShop.test.tsx
    │   ├── constants.ts
    │   ├── hooks/
    │   │   └── use-shop/
    │   │       ├── use-shop.ts
    │   │       └── use-shop.test.tsx
    │   └── components/
    │       └── ShopStatus/
    │           ├── ShopStatus.tsx
    │           └── ShopStatus.test.tsx
    └── PublicationDetail/
        ├── PublicationDetail.tsx                    # pasa sellerAccountId al bloque de tienda
        ├── PublicationDetail.test.tsx
        └── components/
            └── PublicationShop/
                ├── PublicationShop.tsx              # Link a /shop/:sellerAccountId
                └── PublicationShop.test.tsx
```

Rutas en `src/app/routes.tsx`:

```tsx
createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Storefront /> },
      { path: 'publication/:id', element: <PublicationDetail /> },
      { path: 'shop/:sellerAccountId', element: <SellerShop /> },
    ],
  },
]);
```

## Responsabilidades

| Área | Responsabilidad |
| --- | --- |
| `shared/api/catalog/get-publications` | Construir `GET /catalog/publication` con `sellerAccountId` opcional, `name`, `page` y `size`; validar la forma y propagar errores/abortos. |
| `shared/api/account/get-public-shop` | Construir `GET /accounts/shops/{sellerAccountId}`; mapear `404` y `400` de identificador inválido a `null`; lanzar error ante red, `5xx`, JSON inválido o forma inválida. |
| `shared/lib/catalog-location/read-catalog-search` | Leer `name`, `page` y `size` con defaults y detectar valores no canónicos. |
| `shared/components/CatalogResults` | Componer toolbar, estados y grilla; leer y escribir `name/page/size`; canonicalizar `page`; transportar `sellerAccountId` al hook de publicaciones. |
| `shared/components/CatalogResults/ProductCard` | Tarjeta compartida con imagen, nombre, precio, moneda, marcador sin imagen y enlace al detalle. |
| `shared/config/shop-chrome` | Definir `LayoutOutletContext` con `setShopName`. |
| `views/Layout/Layout` | Mantener header, buscador, `AccountSession` y `<Outlet />`; mostrar el nombre de tienda como marca cuando existe. |
| `views/Layout/ProductSearch` | Detectar la ruta de tienda, mostrar la casilla solo allí, aplicarla al enviar y navegar a la tienda o al catálogo global. |
| `views/Storefront/Storefront` | Vista del catálogo global: usa `CatalogResults` sin `sellerAccountId` y sus copias de estado vacío. |
| `views/SellerShop/SellerShop` | Leer `sellerAccountId`, orquestar `useShop`, sincronizar la marca del header, redirigir en «no existe» y montar `CatalogResults` en éxito. |
| `views/SellerShop/hooks/use-shop` | Estados `loading`, `success`, `not-found` y `error`; reintento y cancelación. |
| `views/SellerShop/components/ShopStatus` | Estados presentacionales de carga y error de tienda con reintento. |
| `views/PublicationDetail/components/PublicationShop` | Bloque de tienda como enlace accesible a `/shop/:sellerAccountId`; no se renderiza si no hay tienda. |

**Cubre:** RF-1 a RF-37 (ver matriz de trazabilidad).

## Contrato HTTP/JSON

### `catalog-api`

```http
GET {VITE_API_BASE_URL}/catalog/publication?sellerAccountId={id}&name={term}&page={n}&size={n}
Accept: application/json
credentials: omit
```

- `sellerAccountId`: opcional. Se envía solo cuando la vista está en una tienda. El filtrado por vendedor es responsabilidad de `catalog-api`.
- `name`: opcional. Se omite cuando el término queda vacío después de normalizarlo.
- `page` y `size`: enteros positivos; `size` no supera 100.
- Respuesta `200` con la forma ya usada por el storefront:

```json
{
  "items": [
    {
      "id": "2f5b0f45-6a3e-4d2c-9a11-0b7e8f9c1d23",
      "name": "Zapatillas urbanas",
      "price": 45999.5,
      "currency": "ARS",
      "stock": 3,
      "images": [
        {
          "id": "9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d",
          "url": "https://cdn.friendly-e-shop.test/zapatillas-1.webp"
        }
      ]
    }
  ],
  "page": 1,
  "size": 24,
  "totalItems": 1,
  "totalPages": 1
}
```

- `200` con `items: []` y `totalItems: 0`: estado vacío; la copia depende del alcance y de si hay búsqueda activa.
- Cualquier otro `!response.ok`, JSON inválido o forma inválida: error de lectura de publicaciones, con reintento.
- No se implementa filtrado, orden ni paginación en el navegador; `CatalogResults` solo presenta lo que devuelve la API.

**Cubre:** RF-4, RF-8, RF-9, RF-14, RF-15, RF-17, RF-18, RF-19, RF-20, RF-22, RF-23, RF-24, RF-25, RF-26, RF-34.

### `account-api`

```http
GET {VITE_API_BASE_URL}/accounts/shops/{sellerAccountId}
Accept: application/json
credentials: omit
```

Respuesta `200`:

```json
{
  "name": "Bazar del Sur",
  "description": "Artículos para el hogar."
}
```

- `200`: tienda configurada; el nombre alimenta la marca del header y la grilla se habilita.
- `404`: vendedor inexistente o sin tienda configurada. El cliente devuelve `null`; la vista redirige a `/`.
- `400`: identificador con formato inválido. Se trata como inexistente (`null`) y redirige a `/`, en consistencia con el caso límite de la spec.
- Red, `5xx`, JSON inválido o forma inválida: error de lectura de tienda; la página se mantiene y muestra reintento, sin redirigir.
- `description` es `string | null`; se conserva en el estado de la vista y no se renderiza.

**Cubre:** RF-4, RF-5, RF-7, RF-21, RF-27, RF-28, RF-35, RF-36.

### Validación estricta del cliente

- `PublicationsResponse`: `items` arreglo de `Publication`, `page`/`size` enteros ≥ 1, `totalItems`/`totalPages` enteros ≥ 0. La validación existente se conserva.
- `PublicShop`: `name` string no vacío, `description` string o `null`.
- Un JSON que no cumpla la forma lanza un `Error` visible como fallo de lectura; nunca se renderiza un estado parcial corrupto.
- Los abortos (`AbortError`) no se convierten en estado de error; los hooks los ignoran.

**Cubre:** RF-4, RF-7, RF-25, RF-35.

## Clientes API

### `getPublications` (ampliación)

```ts
type GetPublicationsInput = {
  sellerAccountId?: string;
  name: string;
  page: number;
  size: number;
  signal?: AbortSignal;
};

function getPublications(input: GetPublicationsInput): Promise<PublicationsResponse>;
```

Comportamiento:

1. Arma `${base}${CATALOG_PATHS.publication}` con `URL`.
2. Agrega `sellerAccountId` a la query solo cuando está definido y no vacío, codificado por `URLSearchParams`.
3. Agrega `name` solo cuando no está vacío.
4. Siempre agrega `page` y `size`.
5. `fetch` con `Accept: application/json`, `credentials: 'omit'` y `signal`.
6. `!response.ok` lanza `Error` con el estado HTTP; parsea y valida la forma antes de devolver.
7. Deja propagar `AbortError`.

Se agrega `CATALOG_QUERY_PARAMS.sellerAccountId = 'sellerAccountId'`. Las pruebas cubren presencia/ausencia de `sellerAccountId`, omisión de `name` vacío, `page`/`size`, respuesta válida, errores y aborto.

**Cubre:** RF-4, RF-8, RF-14, RF-15, RF-17, RF-19, RF-20, RF-22, RF-25.

### `getPublicShop` (ajuste acotado)

```ts
type GetPublicShopInput = {
  sellerAccountId: string;
  signal?: AbortSignal;
};

function getPublicShop(input: GetPublicShopInput): Promise<PublicShop | null>;
```

Comportamiento:

1. Arma `${base}${ACCOUNT_PATHS.publicShop}/${encodeURIComponent(sellerAccountId)}`.
2. Usa `Accept: application/json` y `credentials: 'omit'`; es una lectura pública.
3. `404` devuelve `null` (vendedor inexistente o sin tienda).
4. `400` devuelve `null` (identificador inválido), para que la vista redirija en lugar de mostrar un error de lectura.
5. Otro `!response.ok`, JSON inválido o forma inválida lanza `Error`.
6. Deja propagar `AbortError`.

**Cubre:** RF-4, RF-5, RF-7, RF-27, RF-28, RF-35, RF-36.

## Utilidad compartida `readCatalogSearch`

Se mueve desde `views/Storefront/lib/read-catalog-search/` a `shared/lib/catalog-location/read-catalog-search.ts`, con su prueba.

```ts
type CatalogSearch = {
  name: string;
  page: number;
  size: number;
  shouldCanonicalizeSearch: boolean;
};

function readCatalogSearch(params: URLSearchParams): CatalogSearch;
```

- `name` se normaliza con `normalizeCatalogSearchTerm` (trim y máximo 100).
- `page` se parsea como entero positivo; inválido o ausente → 1.
- `size` se parsea como entero positivo ≤ `CATALOG_MAX_PAGE_SIZE`; inválido o ausente → `CATALOG_PAGE_SIZE`.
- `shouldCanonicalizeSearch` es `true` cuando `page` o `size` vienen en la URL pero no son válidos; `CatalogResults` los reemplaza por los valores por defecto con `replace`.
- `ProductSearch` usa el `size` leído para conservar el tamaño activo al buscar.
- `CatalogResults` usa el resultado para leer la búsqueda y para construir los enlaces de página y tamaño.

**Cubre:** RF-17, RF-18, RF-19, RF-20, RF-32, RF-33.

## Componente compartido `CatalogResults`

`src/app/shared/components/CatalogResults/CatalogResults.tsx` concentra la experiencia de grilla que hoy vive en `Storefront`.

```ts
type CatalogResultsProps = {
  sellerAccountId?: string;
  emptyCatalog: { title: string; hint: string };
};
```

Comportamiento:

1. Lee `useSearchParams` y `readCatalogSearch` para obtener `name`, `page`, `size` y `shouldCanonicalizeSearch`.
2. Llama `usePublications({ sellerAccountId, name, page, size })`.
3. Calcula `totalPages`, `isPageOutOfRange` y `shouldShowLoading` con la misma regla del storefront.
4. Si `shouldShowLoading`, reemplaza la URL con `buildCatalogSearchParams({ name, page: 1, size })` y `replace: true`.
5. Renderiza un contenedor `flex flex-col gap-4` con:
   - `CatalogToolbar` con `size`, `onSelectSize` y, solo en grilla, `page`, `totalPages`, `onSelectPage`.
   - `ProductGridStatus` para `loading`, `error` (con `retry`) y `empty` (con `searchTerm` y `emptyCatalog`).
   - `ProductGrid` para `grid`, con `products`, `size` y `from = { name, page, size }`.
6. `handleSelectPage(nextPage)` conserva `name` y `size`.
7. `handleSelectSize(nextSize)` fija `page: 1` y conserva `name`.
8. Al cambiar página o tamaño, `setSearchParams` actualiza la URL sin recargar el documento y sin salir de la ruta actual; en la tienda, la ruta sigue siendo `/shop/:sellerAccountId`.
9. La copia genérica (cargando, error, reintentar, «Productos por página», «Sin imagen») se mueve a `CatalogResults/constants.ts`. La copia del estado vacío sin búsqueda se recibe por `emptyCatalog`, porque difiere entre catálogo global y tienda.
10. `ProductGridStatus` recibe `emptyCatalog` y sigue usando `buildEmptySearchMessage` cuando hay `searchTerm`.
11. `ProductCard` y `ProductGrid` se mueven con sus pruebas; `ProductCard` conserva el enlace a `/publication/:id` con `state={{ from }}`, la activación por Espacio y el `aria-label` «Ver <nombre>».
12. No se crean barrels nuevos; las vistas importan `CatalogResults` por su ruta directa.

`Storefront` queda como:

```tsx
<section aria-label={STOREFRONT_COPY.sectionLabel} className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
  <CatalogResults emptyCatalog={STOREFRONT_COPY.emptyCatalog} />
</section>
```

**Cubre:** RF-8, RF-9, RF-10, RF-14, RF-15, RF-17, RF-18, RF-19, RF-20, RF-22, RF-23, RF-24, RF-25, RF-26, RF-29, RF-33, RF-34, RF-37.

## Header: marca de tienda y buscador con alcance

### `Layout` y `LayoutOutletContext`

- `src/app/shared/config/shop-chrome.ts`:

```ts
export type LayoutOutletContext = {
  setShopName: (name: string | null) => void;
};
```

- `Layout` mantiene `shopName` en estado local y pasa `{ setShopName }` a `<Outlet context={...} />` con una referencia estable (`useMemo`).
- La marca visible usa `shopName ?? 'Friendly E-Shop'` en el mismo `<p>` que hoy muestra «Friendly E-Shop»; se conservan `truncate`, `min-w-0` y el resto del layout.
- `Layout` no modifica `document.title`.
- `AccountSession`, el buscador y las acciones de cuenta se mantienen montados sin cambios de contrato.
- `Layout.test.tsx` cubre la marca por defecto y la marca cuando el contexto entrega un nombre.

**Cubre:** RF-5, RF-6, RF-8, RF-29, RF-30, RF-31.

### `ProductSearch` con casilla de tienda

- Detecta la ruta con `matchPath('/shop/:sellerAccountId', location.pathname)`. `sellerAccountId` es `null` fuera de la ruta de tienda.
- Mantiene `searchWithinShop` como estado local, inicializado en `true`; un efecto lo vuelve a `true` cuando cambia `sellerAccountId` (entrar a otra tienda).
- La casilla se renderiza solo cuando `sellerAccountId !== null`, con etiqueta «Buscar dentro de esta tienda», foco visible y área operativa de al menos 44 px.
- Al enviar el formulario (Enter o lupa):
  1. Lee y normaliza el término con `normalizeCatalogSearchTerm` (máximo 100, trim).
  2. Obtiene `size` con `readCatalogSearch(searchParams)`.
  3. Construye `URLSearchParams` con `buildCatalogSearchParams({ name: term, page: 1, size })`.
  4. Si está en tienda y `searchWithinShop` es `true`, navega a `/shop/${encodeURIComponent(sellerAccountId)}` con esos parámetros.
  5. En cualquier otro caso (fuera de tienda o casilla desmarcada), navega a `/` con esos parámetros.
- Si el término queda vacío, no se agrega `name`; la grilla del alcance activo se muestra sin filtro.
- La casilla no existe en `/` ni en `/publication/:id`; por lo tanto, fuera de la tienda el comportamiento del buscador es el actual.
- El formulario se reacomoda en una columna (fila input + lupa, debajo la casilla) para no romper el header desde 320 px.

**Cubre:** RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17, RF-18, RF-32, RF-37.

## Vista `SellerShop` y hook `useShop`

### `useShop`

`src/app/views/SellerShop/hooks/use-shop/use-shop.ts`:

```ts
type ShopState =
  | { status: 'loading'; shop: null }
  | { status: 'not-found'; shop: null }
  | { status: 'error'; shop: null; error: Error }
  | { status: 'success'; shop: PublicShop };

function useShop(sellerAccountId: string | undefined): {
  state: ShopState;
  retry: () => void;
};
```

Comportamiento:

1. Si `sellerAccountId` es `undefined` o vacío, el estado es `not-found` sin ejecutar `fetch`.
2. Monta en `loading` y llama `getPublicShop({ sellerAccountId, signal })`.
3. `null` → `not-found`; rechazo no abortado → `error`; aborto se ignora.
4. `retry` incrementa un contador de intentos y vuelve a `loading`.
5. Cada lectura usa una clave compuesta por `sellerAccountId` e intento, de modo que una respuesta vieja no pisa a la actual.
6. El cleanup aborta la lectura al cambiar de tienda o al desmontar.
7. No hay polling ni revalidación automática.
8. La descripción viaja dentro de `shop` y no se usa en el render.

**Cubre:** RF-4, RF-5, RF-7, RF-21, RF-27, RF-28, RF-35, RF-36.

### `SellerShop`

`src/app/views/SellerShop/SellerShop.tsx`:

1. Lee `sellerAccountId` con `useParams<{ sellerAccountId: string }>()`.
2. Llama `useShop(sellerAccountId)`.
3. Obtiene `setShopName` de `useOutletContext<LayoutOutletContext>()`.
4. Deriva `shopName = state.status === 'success' ? state.shop.name : null` y lo sincroniza con `Layout` en un efecto con cleanup que vuelve a `null`; así la marca se limpia al salir o al fallar la tienda.
5. Renderiza una sección con el mismo contenedor del storefront (`mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14`, `aria-label` «Productos de la tienda»):
   - `not-found` (incluye `sellerAccountId` ausente, `404` o `400`): `<Navigate to="/" replace />`.
   - `loading`: `ShopStatus` en modo carga.
   - `error`: `ShopStatus` en modo error con `retry`, sin redirigir.
   - `success`: `CatalogResults` con `sellerAccountId` y el estado vacío propio de la tienda.
6. No renderiza `shop.description`.
7. No cambia `document.title`.
8. El `CatalogResults` se monta solo en éxito; por eso la grilla no consulta publicaciones de una tienda inexistente y la carga de tienda se muestra antes que la de publicaciones.

**Cubre:** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-21, RF-22, RF-27, RF-28, RF-30, RF-31, RF-35, RF-36.

### `ShopStatus`

`src/app/views/SellerShop/components/ShopStatus/ShopStatus.tsx`:

- `loading`: `role="status"`, `aria-live="polite"`, texto «Cargando tienda…» y esqueletos que reservan espacio.
- `error`: `role="alert"`, mensaje «No pudimos cargar la tienda. Revisá tu conexión e intentá de nuevo.» y botón «Reintentar» de al menos 44 px que invoca `retry`.
- Conserva el lenguaje visual de `ProductGridStatus` (borde, tarjeta, tipografía y foco).

**Cubre:** RF-21, RF-35, RF-36.

## Entrada desde el detalle de publicación

- `PublicationDetail` pasa `sellerAccountId={publication.sellerAccountId}` a `PublicationShop`.
- `PublicationShop` recibe `{ shop: PublicShop | null; sellerAccountId: string }`.
- Si `shop === null`, no renderiza nada, igual que hoy.
- Si hay tienda, renderiza un `<Link>` a `/shop/${encodeURIComponent(sellerAccountId)}` que envuelve el bloque visual existente (borde, `h2` «Tienda» y nombre público).
- El enlace tiene nombre accesible «Ver tienda <nombre>», foco visible, hover consistente y área operativa de al menos 44 px.
- La navegación es interna (sin recarga) y la URL resultante es compartible.
- No se agregan acciones de compra, edición ni datos de la descripción.

**Cubre:** RF-1, RF-2, RF-3, RF-8, RF-31.

## Estados y mensajes

| Estado | Condición | Render |
| --- | --- | --- |
| Tienda cargando | `useShop` en `loading` | Sección de tienda con `ShopStatus` «Cargando tienda…»; header y buscador siguen montados. |
| Tienda no encontrada | `useShop` en `not-found` (`404`, `400` o id ausente) | `<Navigate to="/" replace />` al catálogo global. |
| Tienda con error | `useShop` en `error` (red, `5xx`, JSON inválido) | Sección de tienda con `ShopStatus` de error y «Reintentar»; la URL se mantiene. |
| Tienda con éxito, publicaciones cargando | `useShop` en `success` y `CatalogResults` en `loading` | Marca con el nombre de la tienda + `ProductGridStatus` «Cargando productos…»; buscador visible y usable. |
| Publicaciones con error | `usePublications` en `error` | Marca con el nombre de la tienda + `ProductGridStatus` de error con «Reintentar». |
| Tienda sin productos y sin búsqueda | `totalItems === 0` y `name === ''` | Estado vacío con la copia propia de la tienda: «Esta tienda todavía no tiene productos disponibles.» |
| Búsqueda sin coincidencias | `totalItems === 0` y `name !== ''` | Estado vacío «No encontramos productos para “<término>”.» |
| Grilla con resultados | `totalItems > 0` | `CatalogToolbar` + `ProductGrid` con tarjetas compartidas. |

- Las copias en español de la tienda viven en `views/SellerShop/constants.ts`.
- Las copias genéricas de grilla viven en `shared/components/CatalogResults/constants.ts`.
- Las copias del catálogo global (etiqueta y estado vacío sin búsqueda) viven en `views/Storefront/constants.ts`.
- No se muestra un estado parcial de tienda si la lectura falla; solo se muestra el error y el reintento.

**Cubre:** RF-21 a RF-28, RF-35, RF-36.

## Accesibilidad, responsive y rendimiento

- HTML semántico: `section`, `nav`, listas de productos, `h2` de tarjetas y enlaces.
- La casilla de tienda tiene `<label>` asociada, foco visible y área de al menos 44 px.
- El bloque de tienda del detalle es un enlace con nombre accesible, foco visible y activación por Enter/Espacio nativa del enlace.
- `ShopStatus` anuncia carga con `role="status"` y error con `role="alert"`; el botón de reintento es accesible por teclado.
- La grilla conserva la navegación por teclado y el foco visible del storefront.
- Responsive desde 320 px: la marca trunca sin desbordar, el formulario se apila y la grilla mantiene sus breakpoints.
- El header y `AccountSession` permanecen montados; el cambio de ruta ocurre dentro de `<Outlet />`.
- Imports directos, sin barrels nuevos y sin componentes definidos dentro de componentes.
- Una lectura de tienda y una de publicaciones por combinación de vendedor, búsqueda, página y tamaño; sin N+1 ni polling.
- Se conservan los tokens de `src/styles.css` y el lenguaje visual; no hay rediseño global.
- Solo se usa `VITE_API_BASE_URL`, que ya es pública; no se agregan secretos ni telemetría.
- No se modifica `document.title` en ningún punto del flujo.

**Cubre:** Requisitos no funcionales y RF-6, RF-8, RF-9, RF-11, RF-12, RF-16, RF-29, RF-30, RF-31.

## Estrategia de pruebas

| Nivel | Archivos | Qué verifica |
| --- | --- | --- |
| Cliente catálogo | `get-publications.test.ts` | URL con/sin `sellerAccountId`, omisión de `name` vacío, `page`/`size`, 200 válido, 5xx, JSON inválido, campos inválidos y aborto. |
| Cliente cuenta | `get-public-shop.test.ts` | URL con `sellerAccountId`, `credentials: 'omit'`, 200 válido, `404` → `null`, `400` → `null`, 5xx, JSON inválido, forma inválida y aborto. |
| Utilidad compartida | `read-catalog-search.test.ts` | Defaults, `page`/`size` válidos, no numéricos, menores a 1, `size` mayor a 100, `shouldCanonicalizeSearch` y normalización de `name`. |
| Hook de publicaciones | `use-publications.test.tsx` | Carga, éxito, error, reintento, cambio de `sellerAccountId`/búsqueda/página/tamaño, abortos y respuestas viejas. |
| Componente compartido | `CatalogResults.test.tsx` | Loading, error con reintento, vacío de catálogo, vacío de búsqueda, grilla, cambio de página/tamaño, corrección de `page` inválida, `sellerAccountId` propagado y ausencia de recarga completa. |
| Piezas de grilla | `ProductCard.test.tsx`, `ProductGrid.test.tsx`, `ProductGridStatus.test.tsx`, `ProductPageSize.test.tsx`, `ProductGridPagination.test.tsx` | Enlace y accesibilidad de tarjeta; prop `from`; estados y reintento; selector de tamaño; paginación. |
| Header | `ProductSearch.test.tsx` | Sin casilla fuera de tienda; casilla visible y marcada en tienda; envío marcado permanece en `/shop/:id`; envío desmarcado va a `/` con `name/page/size`; término vacío; límite de 100; Enter y lupa. |
| Hook de tienda | `use-shop.test.tsx` | `loading → success`, `null → not-found`, `error`, reintento recuperado, aborto al cambiar de id y al desmontar, respuesta vieja ignorada, id ausente sin `fetch`. |
| Estado de tienda | `ShopStatus.test.tsx` | Carga con `role="status"`; error con `role="alert"` y reintento por teclado. |
| Vista de tienda | `SellerShop.test.tsx` | Carga, error con reintento sin redirección, éxito con grilla, `not-found` redirige a `/`, marca de tienda publicada en el layout, descripción no renderizada y `document.title` intacto. |
| Layout | `Layout.test.tsx` | Marca por defecto «Friendly E-Shop»; marca reemplazada por el nombre de tienda cuando el contexto lo entrega; `AccountSession` y buscador montados. |
| Bloque de tienda | `PublicationShop.test.tsx` | Enlace a `/shop/:sellerAccountId`, nombre accesible, foco y ausencia de render cuando `shop` es `null`. |
| Detalle de publicación | `PublicationDetail.test.tsx` | El bloque de tienda recibe `sellerAccountId` y enlaza a la tienda; no se altera el resto del detalle. |
| Integración | `SellerShop.test.tsx` / pruebas de router | Detalle → tienda → marca/grilla; búsqueda dentro de la tienda; desmarcar y buscar → `/` con parámetros; vendedor inexistente o sin tienda → `/`; error de tienda → reintento; error de publicaciones → reintento. |

- Se actualizan las pruebas existentes de `Storefront`, `ProductCard`, `ProductGrid` y `ProductGridStatus` para las nuevas rutas de import.
- Se mantienen strings esperados explícitos en los tests de contrato para no repetir errores de las constantes.
- Cobertura mínima exigida por el repo: 90 % de líneas (`npm run coverage:check`).
- Verificación final con `npm run verify` (lint, cobertura con umbral y build de producción).

## Trazabilidad de RF

| RF | Cobertura técnica |
| --- | --- |
| RF-1 | `PublicationShop` es un enlace a `/shop/:sellerAccountId`; `PublicationDetail` pasa `sellerAccountId`. |
| RF-2 | Ruta `shop/:sellerAccountId` bajo `Layout` en `routes.tsx`. |
| RF-3 | `SellerShop` lee `sellerAccountId` de `useParams`; abrir, recargar o compartir la URL ejecuta la misma lectura. |
| RF-4 | `getPublicShop` y `useShop` solicitan `{ name, description }` por `sellerAccountId`. |
| RF-5 | `SellerShop` publica el nombre en `LayoutOutletContext`; `Layout` lo muestra como marca visible. |
| RF-6 | No se modifica `document.title`; prueba de regresión en `SellerShop`. |
| RF-7 | `useShop` conserva `description`; `SellerShop` no la renderiza. |
| RF-8 | `SellerShop` se monta bajo `Layout` (header/buscador) y renderiza `CatalogResults` (grilla). |
| RF-9 | `CatalogResults` reutiliza `ProductCard`/`ProductGrid` con imagen, nombre, precio, moneda y marcador sin imagen. |
| RF-10 | `CatalogResults` reutiliza `CatalogToolbar`, `ProductPageSize` y `ProductGridPagination` del storefront. |
| RF-11 | `ProductSearch` muestra la casilla solo cuando `matchPath('/shop/:sellerAccountId')` coincide. |
| RF-12 | `searchWithinShop` se inicializa en `true` y se resetea al cambiar de tienda. |
| RF-13 | La casilla se renderiza condicionada a la ruta de tienda; en `/` y `/publication/:id` no existe. |
| RF-14 | `ProductSearch` navega a `/shop/:id?name=…`; `CatalogResults` envía `sellerAccountId` a `getPublications`. |
| RF-15 | `ProductSearch` con la casilla desmarcada navega a `/?name=…`; `CatalogResults` sin `sellerAccountId`. |
| RF-16 | `ProductSearch` usa el submit del formulario, disparado por Enter y por la lupa. |
| RF-17 | `normalizeCatalogSearchTerm` omite `name` vacío; `getPublications` no envía `name`. |
| RF-18 | `ProductSearch` y `CatalogResults` usan `buildCatalogSearchParams` sobre la ruta de tienda. |
| RF-19 | `CatalogResults.handleSelectPage` conserva `name` y `size` en la URL. |
| RF-20 | `CatalogResults.handleSelectSize` fija `page: 1` y conserva `name`. |
| RF-21 | `useShop` en `loading` y `ShopStatus` «Cargando tienda…». |
| RF-22 | `CatalogResults` en `loading` y `ProductGridStatus` «Cargando productos…». |
| RF-23 | `ProductGridStatus` modo vacío con `searchTerm` no vacío y mensaje de búsqueda. |
| RF-24 | `ProductGridStatus` modo vacío con `emptyCatalog` propio de la tienda. |
| RF-25 | `usePublications` estado `error` y `ProductGridStatus` con reintento. |
| RF-26 | `usePublications.retry` incrementa el intento y vuelve a consultar. |
| RF-27 | `getPublicShop` mapea `404`/`400` a `null`; `SellerShop` renderiza `<Navigate to="/" replace />`. |
| RF-28 | El mismo flujo de `null` → redirección cubre al vendedor sin tienda configurada. |
| RF-29 | `Layout` mantiene `ProductSearch` montado durante la carga de publicaciones. |
| RF-30 | Ruta pública sin guardia de sesión; clientes con `credentials: 'omit'`. |
| RF-31 | `Layout` conserva header, buscador y `AccountSession`; solo cambia el texto de marca. |
| RF-32 | `ProductSearch` usa `maxLength` 100 y `normalizeCatalogSearchTerm`. |
| RF-33 | `readCatalogSearch` marca `shouldCanonicalizeSearch`; `CatalogResults` corrige a `page: 1` con `replace`. |
| RF-34 | `CatalogResults` reutiliza `CATALOG_PAGE_SIZE_OPTIONS` del storefront; no define una lista propia. |
| RF-35 | `useShop` estado `error` y `ShopStatus` con reintento; la ruta se mantiene y no redirige. |
| RF-36 | `useShop.retry` incrementa el intento y vuelve a leer la tienda. |
| RF-37 | `ProductSearch` desmarcado navega a `/?name=…&page=…&size=…` con `buildCatalogSearchParams`. |

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| La spec 004 enumera 12, 24, 48, 64 y 100, mientras que la constante vigente del storefront debe ser la única fuente. | `CatalogResults` reutiliza `CATALOG_PAGE_SIZE_OPTIONS`; no se crea una segunda lista en la tienda. La verificación exige que la tienda ofrezca exactamente las mismas opciones que el storefront. Cualquier ajuste de valores pertenece a la constante compartida y al alcance de la spec 002. |
| Identificador inválido con un código HTTP distinto de `400`. | El contrato asumido mapea `404` y `400` a «inexistente». Si `account-api` usa otro código para formato inválido, debe mapearse a `null` en `getPublicShop` y cubrirse con una prueba de contrato. |
| Distinguir «no existe» de «fallo de lectura» en la tienda. | `null` (404/400) redirige; cualquier rechazo no abortado (red, 5xx, JSON inválido) muestra `ShopStatus` de error y reintento. Son estados separados en `useShop`. |
| La marca del header queda con el nombre de la tienda anterior al navegar. | El efecto de `SellerShop` limpia `setShopName(null)` al desmontar o cambiar de tienda; `Layout` usa el valor por defecto cuando no hay nombre. |
| La casilla de tienda no se resetea al entrar a otra tienda. | `ProductSearch` reinicia `searchWithinShop` a `true` cuando cambia `sellerAccountId`; fuera de la ruta de tienda la casilla no se renderiza. |
| El header se rompe en 320 px al agregar la casilla. | El formulario se apila en columna; la casilla tiene foco visible y área de 44 px; se valida móvil y escritorio. |
| La grilla de la tienda consulta publicaciones de un vendedor inexistente. | `CatalogResults` se monta solo en `success` de `useShop`; antes no hay lectura de publicaciones. |
| Respuestas fuera de orden al cambiar de tienda, búsqueda, página o tamaño. | `AbortController` + clave de solicitud con vendedor, búsqueda, página, tamaño e intento en `usePublications`; clave con vendedor e intento en `useShop`. |
| Respuestas viejas pisan el estado actual. | Cada hook compara la clave de la respuesta con la clave vigente antes de exponer el estado. |
| Deriva entre el contrato cross-repo y la validación estricta. | Validar exactamente las formas acordadas; pruebas de contrato explícitas para `PublicShop` y `PublicationsResponse`. |
| Regresión en el catálogo global por mover componentes a `shared/`. | Mover sin cambios de comportamiento, actualizar imports y pruebas, y ejecutar la suite completa de `Storefront`. |
| La tarjeta de la tienda abre el detalle y el retorno del detalle apunta al catálogo global. | Es el comportamiento heredado de la spec 003; extender el contexto de retorno a la tienda queda fuera de alcance de este corte. |
| Cobertura insuficiente por ramas de error. | Pruebas directas de clientes, hooks, `CatalogResults`, `ProductSearch`, `SellerShop` y `ShopStatus`; `npm run coverage:check`. |

## Verificación

- `npm test` (unitarios, lint y build de producción).
- `npm run coverage` y `npm run coverage:check` (mínimo 90 % de líneas).
- `npm run verify` como cierre completo.
- Comprobación manual en 320 px, tablet y escritorio:
  - Detalle de publicación → bloque de tienda → `/shop/:sellerAccountId`.
  - Marca del header con el nombre de la tienda; título de la pestaña sin cambios.
  - Casilla «Buscar dentro de esta tienda» visible solo en la tienda, marcada por defecto.
  - Búsqueda con casilla marcada: permanece en la tienda y filtra por nombre.
  - Búsqueda con casilla desmarcada: navega a `/` y refleja término, página y tamaño en la URL global.
  - Enter y lupa; término vacío; término de 100 caracteres; `page` inválida corregida a 1.
  - Cambio de página y de tamaño de página conservando término y alcance.
  - Vendedor inexistente, identificador inválido y vendedor sin tienda: redirección a `/`.
  - Error de lectura de tienda: la página se mantiene, muestra error y reintenta.
  - Error de lectura de publicaciones: error en la grilla y reintento.
  - Estados vacíos: tienda sin productos y búsqueda sin coincidencias.
  - La descripción no se muestra.
- Navegación por teclado y foco visible en la casilla, la lupa, el bloque de tienda, el selector de tamaño, la paginación y el reintento.
- Confirmar que el header y `AccountSession` siguen operativos.

## Fuera de alcance

- Filtrado, consulta a bases de datos o cálculo de resultados en el navegador (responsabilidad de `fes-catalog-api`).
- Lectura de tiendas o validación de vendedores en el navegador (responsabilidad de `fes-account-api`).
- Modificar `fes-catalog-api`, `fes-account-api` o `fes-panel-api`.
- Cambiar `document.title` o el título de la pestaña.
- Mostrar la descripción de la tienda en esta iteración.
- Rediseño general del storefront, del header o del lenguaje visual.
- Edición, publicación o baja de publicaciones o de la tienda.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Filtros u orden por campos distintos del nombre.
- Autenticación, Keycloak u otros flujos de negocio no descritos en la spec.
- Actualización automática en vivo cuando cambian las publicaciones de la tienda.
- Extender el contexto de retorno del detalle de publicación para volver a la tienda cuando el producto se abrió desde su grilla.
