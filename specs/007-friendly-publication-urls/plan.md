# Plan 007 — URLs amigables en el storefront

Plan técnico para `client-web` en la rama `007/feat-friendly-publication-urls`. Implementa `specs/007-friendly-publication-urls/spec.md` sin modificar manifiestos ni agregar dependencias. Consume los contratos públicos `GET /accounts/shops/{shopSlug}`, `GET /accounts/shops/by-account/{sellerAccountId}` y `GET /catalog/publication/{productRef}` de `fes-account-api` y `fes-catalog-api`, y los campos `sellerAccountId`, `slug` y `publicId` que las lecturas públicas exponen. No modifica `fes-account-api`, `fes-catalog-api`, `fes-panel-web` ni `fes-infra`.

## Objetivo técnico

Reemplazar las rutas basadas en UUID por las rutas canónicas `/shop/{shopSlug}`, `/shop/{shopSlug}/publication/{productRef}` y `/publication/{productRef}`, donde `shopSlug = {slug}-{publicId}` y `productRef = {slug}-{publicId}` o `{publicId}`. La tienda se resuelve con `GET /accounts/shops/{shopSlug}` y se usa su `sellerAccountId` para filtrar el catálogo; el detalle global obtiene la tienda con `GET /accounts/shops/by-account/{sellerAccountId}`; el detalle de publicación se resuelve con `GET /catalog/publication/{productRef}`.

Todas las URL internas se arman con el slug y el `publicId` vigentes. Cuando un enlace llega con un slug anterior, la vista redirige con `replace` a la URL canónica conservando el contexto de tienda o global, los parámetros de URL y el estado de navegación. Los identificadores con formato UUID no se resuelven: la tienda se trata como inexistente y la publicación se muestra como no encontrada. En el detalle dentro de una tienda se valida la pertenencia de la publicación al `sellerAccountId` de la tienda resuelta. Se conservan búsqueda dentro de la tienda, paginación, tema, logo, descripción, estados y agrupación por categoría existentes.

## Decisiones de arquitectura

| Decisión | Motivo | Regla aplicada / RF |
| --- | --- | --- |
| Rutas `shop/:shopSlug` con hijas `index` y `publication/:productRef`; ruta global `publication/:productRef`. | La URL es la fuente de verdad de la identidad; los parámetros reflejan los contratos públicos y eliminación de `:id`/`:sellerAccountId` de las rutas. | `struct-app-layer`, `bound-feature-scoped-routing`; RF-1, RF-2, RF-3 |
| Nueva utilidad `shared/lib/storefront-urls/` para detectar UUID, construir `shopSlug`/`productRef`, armar paths codificados, comparar canonicalidad y reemplazar el segmento de tienda preservando el resto del path. | Varias vistas y componentes comparten reglas de formato, canonicalización y guardia UUID; una única utilidad evita duplicación y deriva entre enlaces y redirecciones. | `struct-shared-layer`, `bound-interface-contracts`, `js-hoist-regexp`; RF-1 a RF-10, RF-21 a RF-31 |
| `PublicShop` amplía su validación con `sellerAccountId`, `slug` y `publicId`; `Publication` y `PublicationDetail` agregan `slug` y `publicId`. | La UI necesita estos campos para armar enlaces, resolver condiciones de redirección y validar pertenencia; un JSON incompleto debe fallar como error de lectura. | `bound-interface-contracts`, `fquery-single-responsibility`; RF-16, RF-17 |
| Se separan dos clientes de cuenta: `getPublicShopBySlug` (`GET /accounts/shops/{shopSlug}`) y `getPublicShopByAccount` (`GET /accounts/shops/by-account/{sellerAccountId}`), con validación de `PublicShop` compartida. | El catálogo de tienda resuelve por slug y el detalle global por cuenta; ambos consumen la misma forma y no deben duplicar el parser ni mezclar endpoints. | `struct-shared-layer`, `fquery-colocate-with-feature`, `fquery-single-responsibility`; RF-12, RF-15, RF-16 |
| El catálogo de tienda obtiene publicaciones con el `sellerAccountId` de la tienda resuelta, no con un parámetro de ruta. | La nueva ruta no expone `sellerAccountId`; la tienda resuelta es la fuente confiable del filtro de vendedor. | `fquery-single-responsibility`, `fcomp-props-as-data-boundary`; RF-13 |
| `CatalogLocation` reemplaza `sellerAccountId` por `shopSlug` para el contexto de navegación y retorno. | Las rutas y enlaces de tienda usan `shopSlug`; el `sellerAccountId` sigue siendo solo el filtro de datos de la API. | `bound-interface-contracts`, `import-unidirectional-flow`; RF-9, RF-11, RF-29 |
| `ProductCard` arma destino global o de tienda según `from.shopSlug` y el `productRef` vigente del producto. | La tarjeta compartida debe generar URLs canónicas en ambos alcances y conservar el contexto de retorno. | `fcomp-props-as-data-boundary`, `bound-feature-scoped-routing`; RF-6, RF-7 |
| `PublicationShop` arma el enlace a la tienda con `shop.slug` y `shop.publicId`; deja de depender del `sellerAccountId` como segmento de URL. | El bloque de tienda del detalle global debe enlazar a la URL canónica de tienda usando la tienda pública resuelta por cuenta. | `fcomp-props-as-data-boundary`, `bound-interface-contracts`; RF-8, RF-15, RF-16 |
| `ProductSearch` reconoce `/shop/:shopSlug` y `/shop/:shopSlug/publication/:productRef` y navega con `buildShopPath(shopSlug)`. | El buscador vive en `Layout`, fuera del `Outlet`, y debe detectar la ruta de tienda y buscar dentro de ella con la nueva URL. | `bound-feature-scoped-routing`, `fstate-lift-minimally`; RF-10, RF-11, RF-36 |
| `ShopScope` resuelve la tienda por `shopSlug`, redirige con `replace` si el slug no es canónico y redirige al catálogo global si la tienda no existe. | Centraliza resolución, tema y canonicalización para catálogo y detalle anidado; evita duplicar la lógica en cada hijo y conserva el path hijo al redirigir. | `fstate-lift-minimally`, `bound-feature-scoped-routing`, `fcomp-container-presentational`; RF-12, RF-21, RF-22, RF-25, RF-30, RF-32, RF-36 |
| `useShop` recibe `shopSlug`, no llama a la API si el valor tiene formato UUID y usa `getPublicShopBySlug`. | La guardia UUID y la carga deben vivir en la orquestación de la vista; la API no debe consultarse para identificadores legados. | `fstate-server-state-separation`, `bound-interface-contracts`; RF-12, RF-30, RF-32, RF-34, RF-35 |
| `usePublicationDetail` recibe `productRef`, no llama a la API si tiene formato UUID, usa `getPublication({ productRef })` y obtiene la tienda del detalle global con `getPublicShopByAccount`. | Unifica resolución y guardia UUID para detalle global y anidado; la tienda del detalle global se lee por cuenta, no por slug. | `fquery-colocate-with-feature`, `fstate-server-state-separation`; RF-14, RF-15, RF-31, RF-34, RF-35 |
| `PublicationDetail` y `ShopPublicationDetail` redirigen con `replace` a la URL canónica cuando el `productRef` recibido no coincida con el `slug` vigente; un `{publicId}` sin slug no redirige. | El slug anterior debe corregirse en la URL; el identificador público sin slug es un alias válido que resuelve el detalle. | `bound-feature-scoped-routing`, `fcomp-container-presentational`; RF-4, RF-5, RF-23, RF-24, RF-26, RF-27, RF-28, RF-29 |
| Las redirecciones usan `<Navigate replace state={location.state}>` conservando `search` y `hash`. | Se reemplaza la entrada actual sin ensuciar el historial y se conserva el contexto de catálogo para que «Volver al catálogo» mantenga búsqueda, página y tamaño. | `nav-hierarchy`, `bound-interface-contracts`; RF-21, RF-22, RF-23, RF-24, RF-29 |
| `ShopPublicationDetail` valida pertenencia comparando `publication.sellerAccountId` con el `sellerAccountId` de la tienda resuelta en `ShopScope`. | La ruta ya no trae `sellerAccountId`; la tienda resuelta es la fuente válida para la pertenencia y permite mantener la supresión del tema cuando hay incongruencia. | `bound-interface-contracts`, `bound-minimize-shared-state`; RF-18, RF-19, RF-20, RF-36 |
| Sin librería nueva ni polling. | `AbortController` y claves de solicitud existentes cubren carga, error, reintento y respuestas viejas; las redirecciones son navegación SPA con `replace`. | `fstate-server-state-separation`; RF-12, RF-14, RF-34, RF-35 |

## Contrato HTTP/JSON

### `account-api`

```http
GET {VITE_API_BASE_URL}/accounts/shops/{shopSlug}
Accept: application/json
credentials: omit
```

```http
GET {VITE_API_BASE_URL}/accounts/shops/by-account/{sellerAccountId}
Accept: application/json
credentials: omit
```

Respuesta `200` en ambas lecturas:

```json
{
  "sellerAccountId": "8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b",
  "slug": "bazar-del-sur",
  "publicId": "b7k2m9",
  "name": "Bazar del Sur",
  "description": "Artículos para el hogar.",
  "headerBackground": "#f8f6f3",
  "headerBorder": "#3f3a35",
  "primary": "#5b544e",
  "accent": "#bd7228",
  "componentBorder": "#d9d3cd",
  "logo": null
}
```

- `sellerAccountId`, `slug` y `publicId` son cadenas no vacías obligatorias.
- `name` no vacío, `description` `string | null`, cinco colores hexadecimales `#RRGGBB` y `logo` `string | null` conservan la validación existente.
- `GET /accounts/shops/{shopSlug}` recibe el slug compuesto `{slug}-{publicId}` y resuelve la tienda por su identificador público; un slug anterior sigue resolviendo la misma tienda.
- `404` y `400` de la lectura devuelven `null`: tienda inexistente o identificador inválido. La vista trata `null` como tienda no encontrada y redirige a `/`.
- Red, `5xx`, JSON inválido o forma inválida lanzan `Error` como fallo de lectura; el catálogo mantiene error y reintento, y el detalle anidado conserva su comportamiento tolerante existente.
- `GET /accounts/shops/by-account/{sellerAccountId}` alimenta el bloque de tienda del detalle global; `404` devuelve `null` y el bloque de tienda se oculta, de forma consistente con el comportamiento actual.

**Cubre:** RF-8, RF-12, RF-15, RF-16, RF-30, RF-32, RF-34, RF-35, RF-36.

### `catalog-api`

```http
GET {VITE_API_BASE_URL}/catalog/publication/{productRef}
Accept: application/json
credentials: omit
```

```http
GET {VITE_API_BASE_URL}/catalog/publication?sellerAccountId={id}&name={term}&page={n}&size={n}
Accept: application/json
credentials: omit
```

La lectura de detalle devuelve la publicación con los campos actuales más `slug` y `publicId`:

```json
{
  "id": "2f5b0f45-6a3e-4d2c-9a11-0b7e8f9c1d23",
  "slug": "zapatillas-urbanas",
  "publicId": "p4x8q1",
  "name": "Zapatillas urbanas",
  "price": 45999.5,
  "currency": "ARS",
  "stock": 3,
  "description": "Suela de goma, talle 42, uso diario.",
  "sellerAccountId": "8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b",
  "category": { "id": "cat-1", "name": "Calzado" },
  "images": [
    {
      "id": "9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d",
      "url": "https://cdn.friendly-e-shop.test/zapatillas-1.webp"
    }
  ]
}
```

Los elementos de `items` en la lectura de listado incorporan `slug` y `publicId` con la misma forma y el resto de `PublicationsResponse` no cambia.

- `GET /catalog/publication/{productRef}` recibe `{slug}-{publicId}` o `{publicId}` y resuelve la publicación por su identificador público; un slug anterior sigue resolviendo la misma publicación.
- `404` devuelve `null`: publicación inexistente, no visible o sin stock disponible; la vista muestra publicación no encontrada en el contexto correspondiente.
- La validación estricta suma `slug` y `publicId` como cadenas no vacías en `Publication` y `PublicationDetail`; falta o forma inválida lanza `Catalog response shape is invalid` o `Publication response shape is invalid` según el cliente.
- `sellerAccountId`, `name`, `page` y `size` de la consulta de listado no cambian; el filtrado, la paginación y la agrupación siguen siendo responsabilidad de la API y de `CatalogResults`.
- El `id` actual se conserva en los DTO y en las claves de lista mientras el contrato lo siga entregando; los enlaces y rutas dejan de depender de él.

**Cubre:** RF-4, RF-5, RF-13, RF-14, RF-17, RF-31, RF-33, RF-34, RF-35.

### Guardia de identificadores UUID

- La guardia se aplica al parámetro completo recibido en la ruta: `shopSlug` y `productRef`.
- Un valor que coincide con el formato UUID `8-4-4-4-12` hexadecimal, sin distinguir mayúsculas, no se envía a la API.
- En tienda, el identificador UUID se convierte en `not-found` y `ShopScope` redirige a `/`.
- En detalle global o anidado, el identificador UUID se convierte en `not-found` y se muestra «Publicación no encontrada» sin consultar la API.
- Un `productRef` con slug y `publicId` no se confunde con un UUID porque no coincide con el formato completo.
- La detección vive en `storefront-urls` y se prueba aislada con valores UUID, slug+publicId, publicId simple y cadenas vacías.

**Cubre:** RF-30, RF-31.

## Estructura objetivo

```text
src/app/
├── routes.tsx                                               # shop/:shopSlug + publication/:productRef
├── shared/
│   ├── api/
│   │   ├── account/
│   │   │   ├── constants.ts                                 # + ACCOUNT_PATHS.publicShopByAccount
│   │   │   ├── types.ts                                     # PublicShop + sellerAccountId, slug, publicId
│   │   │   ├── validators.ts                                # parser/validación compartida de PublicShop
│   │   │   ├── get-public-shop-by-slug/
│   │   │   │   ├── get-public-shop-by-slug.ts               # GET /accounts/shops/{shopSlug}
│   │   │   │   └── get-public-shop-by-slug.test.ts
│   │   │   ├── get-public-shop-by-account/
│   │   │   │   ├── get-public-shop-by-account.ts            # GET /accounts/shops/by-account/{sellerAccountId}
│   │   │   │   └── get-public-shop-by-account.test.ts
│   │   │   └── get-public-shop/                             # se elimina; reemplazado por los dos clientes nuevos
│   │   └── catalog/
│   │       ├── types.ts                                     # Publication/PublicationDetail + slug, publicId
│   │       ├── validators.ts                                # validación de slug/publicId
│   │       ├── get-publication/
│   │       │   ├── get-publication.ts                       # productRef en path + valida slug/publicId
│   │       │   └── get-publication.test.ts
│   │       └── get-publications/
│   │           ├── get-publications.ts                      # valida slug/publicId de items
│   │           └── get-publications.test.ts
│   ├── components/
│   │   ├── CatalogResults/
│   │   │   ├── CatalogResults.tsx                           # props sellerAccountId + shopSlug; from con shopSlug
│   │   │   ├── CatalogResults.test.tsx
│   │   │   ├── ProductCard/ProductCard.tsx                  # links canónicos global/tienda
│   │   │   ├── ProductCard/ProductCard.test.tsx
│   │   │   ├── ProductGrid/ProductGrid.tsx                  # sin cambios de contrato; from actualizado
│   │   │   └── ProductCategoryGroups/ProductCategoryGroups.tsx
│   │   └── PublicationDetailContent/
│   │       ├── PublicationDetailContent.tsx                 # PublicShop ampliado + PublicationShop sin sellerAccountId
│   │       └── PublicationShop/PublicationShop.tsx          # link canónico /shop/{shopSlug}
│   ├── config/
│   │   └── shop-chrome.ts                                   # ShopState/Context sin campos nuevos obligatorios
│   └── lib/
│       ├── catalog-location/
│       │   ├── catalog-location.ts                          # CatalogLocation.shopSlug + build/read/resolve
│       │   └── catalog-location.test.ts
│       └── storefront-urls/
│           ├── storefront-urls.ts                           # UUID, slug/ref, paths, canonicalidad, reemplazo de path
│           └── storefront-urls.test.ts
└── views/
    ├── Layout/
    │   └── ProductSearch/
    │       ├── ProductSearch.tsx                            # paths shopSlug/productRef + nav canónica
    │       └── ProductSearch.test.tsx
    ├── ShopScope/
    │   ├── ShopScope.tsx                                    # resolución por shopSlug, redirect canónico y not-found
    │   ├── ShopScope.test.tsx
    │   ├── ShopScope.integration.test.tsx
    │   └── hooks/use-shop/
    │       ├── use-shop.ts                                  # shopSlug + guardia UUID + getPublicShopBySlug
    │       └── use-shop.test.tsx
    ├── SellerShop/
    │   ├── SellerShop.tsx                                   # sellerAccountId y shopSlug desde la tienda resuelta
    │   ├── SellerShop.test.tsx
    │   └── SellerShop.integration.test.tsx
    ├── ShopPublicationDetail/
    │   ├── ShopPublicationDetail.tsx                        # productRef + pertenencia + redirect canónico
    │   └── ShopPublicationDetail.test.tsx
    ├── PublicationDetail/
    │   ├── PublicationDetail.tsx                            # productRef + redirect canónico global
    │   ├── PublicationDetail.test.tsx
    │   ├── PublicationDetail.integration.test.tsx
    │   └── hooks/use-publication-detail/
    │       ├── use-publication-detail.ts                    # productRef + UUID + tienda por cuenta
    │       └── use-publication-detail.test.tsx
    └── Storefront/Storefront.tsx                            # sin cambios funcionales
```

Rutas en `src/app/routes.tsx`:

```tsx
createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Storefront /> },
      { path: 'publication/:productRef', element: <PublicationDetail /> },
      {
        path: 'shop/:shopSlug',
        element: <ShopScope />,
        children: [
          { index: true, element: <SellerShop /> },
          { path: 'publication/:productRef', element: <ShopPublicationDetail /> },
        ],
      },
    ],
  },
]);
```

Las rutas antiguas con UUID siguen cayendo en `:shopSlug` o `:productRef`; la guardia UUID las trata como no encontradas sin necesidad de rutas adicionales.

**Cubre:** RF-1, RF-2, RF-3, RF-4, RF-5.

## Responsabilidades

| Área | Responsabilidad |
| --- | --- |
| `shared/lib/storefront-urls` | Detectar UUID, construir `shopSlug` y `productRef`, armar paths codificados, decidir canonicalidad y reemplazar el segmento de tienda preservando el sufijo del path. |
| `shared/api/account/validators` | Validar y normalizar `PublicShop` completo, incluidos `sellerAccountId`, `slug` y `publicId`. |
| `getPublicShopBySlug` | Resolver tienda por `shopSlug` con `GET /accounts/shops/{shopSlug}`; mapear `404`/`400` a `null` y propagar errores/abortos. |
| `getPublicShopByAccount` | Obtener tienda por `sellerAccountId` con `GET /accounts/shops/by-account/{sellerAccountId}`; mapear `404` a `null` y propagar errores/abortos. |
| `shared/api/catalog/types` y `validators` | Agregar `slug` y `publicId` a `Publication` y `PublicationDetail`; validar cadenas no vacías. |
| `getPublication` | Construir `GET /catalog/publication/{productRef}` con `productRef` codificado; conservar `404 → null` y validación estricta. |
| `getPublications` | Validar `slug` y `publicId` en cada item; conservar query `sellerAccountId/name/page/size` y validación de respuesta. |
| `shared/lib/catalog-location` | Cambiar el contexto de ruta de `sellerAccountId` a `shopSlug`, construir href canónico, leer `state.from` y resolver el retorno por defecto a la tienda actual. |
| `views/ShopScope` | Resolver tienda por `shopSlug`, redirigir a `/` si no existe, redirigir con `replace` al slug canónico conservando path hijo/query/state y publicar tema/estado al `Outlet`. |
| `views/ShopScope/hooks/use-shop` | Estados `loading`/`not-found`/`error`/`success` para `shopSlug`; guardia UUID; reintento y cancelación. |
| `views/SellerShop` | Pasar `sellerAccountId` y `shopSlug` de la tienda resuelta a `CatalogResults`; conservar descripción al pie y estados. |
| `CatalogResults` | Mantener filtro por `sellerAccountId`, paginación, búsqueda y agrupación; propagar `shopSlug` en `from` y en el alcance. |
| `ProductCard` | Armar `/publication/{slug}-{publicId}` o `/shop/{shopSlug}/publication/{slug}-{publicId}` con los valores vigentes y conservar accesibilidad. |
| `ProductSearch` | Detectar rutas con `shopSlug` y `productRef`, mostrar la casilla de tienda y navegar a `/shop/{shopSlug}` o `/`. |
| `PublicationDetail` | Leer `productRef`, redirigir con `replace` si el slug de producto no es canónico, conservar retorno y mostrar contenido/estados. |
| `usePublicationDetail` | Resolver publicación por `productRef`, guardia UUID, obtener tienda global por cuenta y conservar reintento/cancelación. |
| `ShopPublicationDetail` | Leer `shopSlug` y `productRef`, validar pertenencia contra la tienda resuelta, redirigir producto a URL canónica y suprimir tema en incongruencia. |
| `PublicationDetailContent` y `PublicationShop` | Renderizar la misma información existente; el bloque de tienda enlaza con `shopSlug` canónico de la tienda resuelta. |
| `Layout` | Sin cambios funcionales: mantiene tema, marca, logo, búsqueda y sesión. |

**Cubre:** RF-1 a RF-39 (ver matriz de trazabilidad).

## Utilidad `storefront-urls`

`src/app/shared/lib/storefront-urls/storefront-urls.ts`:

```ts
type ShopIdentity = { slug: string; publicId: string };
type ProductIdentity = { slug: string; publicId: string };

export function isUuidIdentifier(value: string): boolean;
export function buildShopSlug(shop: ShopIdentity): string;
export function buildProductRef(product: ProductIdentity): string;
export function buildShopPath(shopSlug: string): string;
export function buildShopPublicationPath(shopSlug: string, productRef: string): string;
export function buildPublicationPath(productRef: string): string;
export function isCanonicalShopSlug(received: string, shop: ShopIdentity): boolean;
export function isCanonicalProductRef(received: string, product: ProductIdentity): boolean;
export function replaceShopSlugInPath(pathname: string, shopSlug: string): string;
```

Comportamiento:

1. `isUuidIdentifier` evalúa el formato UUID completo `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` sin distinguir mayúsculas; se compila una sola vez a nivel de módulo.
2. `buildShopSlug({ slug, publicId })` devuelve `${slug}-${publicId}` y `buildProductRef` hace lo mismo con el producto.
3. `buildShopPath`, `buildShopPublicationPath` y `buildPublicationPath` usan `encodeURIComponent` sobre cada segmento; los guiones del slug y del `publicId` se conservan.
4. `isCanonicalShopSlug(received, shop)` compara exactamente con `buildShopSlug(shop)`.
5. `isCanonicalProductRef(received, product)` devuelve `true` si `received` es igual a `buildProductRef(product)` o si es igual a `product.publicId`; en cualquier otro caso devuelve `false`.
6. `replaceShopSlugInPath(pathname, shopSlug)` reemplaza solo el segundo segmento de un path `/shop/{segmento}/...` por el `shopSlug` codificado y conserva el resto de segmentos, barras, query y hash fuera de su responsabilidad; no altera paths fuera de `/shop/`.
7. Las funciones no leen estado global ni hacen fetch; se prueban de forma aislada.

**Cubre:** RF-1 a RF-10, RF-21 a RF-31.

## Clientes API y validación

### `getPublicShopBySlug`

`src/app/shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug.ts`:

```ts
type GetPublicShopBySlugInput = {
  shopSlug: string;
  signal?: AbortSignal;
};

function getPublicShopBySlug(input: GetPublicShopBySlugInput): Promise<PublicShop | null>;
```

Comportamiento:

1. Arma `${getApiBaseUrl()}${ACCOUNT_PATHS.publicShop}/${encodeURIComponent(input.shopSlug)}`.
2. Usa `Accept: application/json`, `credentials: 'omit'` y `signal`.
3. `404` y `400` devuelven `null`.
4. Otro `!response.ok` lanza `Error` con el estado HTTP.
5. Parsea y valida con el parser compartido de `PublicShop`; una forma inválida lanza `Shop response shape is invalid`.
6. Deja propagar `AbortError`.
7. No decide la redirección ni la guardia UUID; eso corresponde a `useShop` y `ShopScope`.

### `getPublicShopByAccount`

`src/app/shared/api/account/get-public-shop-by-account/get-public-shop-by-account.ts`:

```ts
type GetPublicShopByAccountInput = {
  sellerAccountId: string;
  signal?: AbortSignal;
};

function getPublicShopByAccount(input: GetPublicShopByAccountInput): Promise<PublicShop | null>;
```

Comportamiento:

1. Arma `${getApiBaseUrl()}${ACCOUNT_PATHS.publicShopByAccount}/${encodeURIComponent(input.sellerAccountId)}`.
2. Usa `Accept: application/json`, `credentials: 'omit'` y `signal`.
3. `404` (y `400` por identificador inválido) devuelve `null`.
4. Otro `!response.ok` lanza `Error` con el estado HTTP.
5. Parsea y valida con el mismo parser compartido de `PublicShop`.
6. Deja propagar `AbortError`.

### `PublicShop` compartido

- `shared/api/account/types.ts` agrega `sellerAccountId: string`, `slug: string`, `publicId: string` y conserva todos los campos visuales actuales.
- `shared/api/account/validators.ts` concentra `toPublicShop`/`isPublicShop`; ambos clientes lo usan y no duplican validaciones.
- Se elimina el cliente `get-public-shop` anterior y se actualizan todos sus imports, mocks y pruebas para que no quede código muerto.

**Cubre:** RF-12, RF-15, RF-16, RF-30, RF-32, RF-34, RF-35.

### Catálogo

- `getPublication` cambia su entrada a `{ productRef: string; signal?: AbortSignal }` y arma `${getApiBaseUrl()}${CATALOG_PATHS.publication}/${encodeURIComponent(input.productRef)}`.
- `isPublicationDetail` exige además `slug` y `publicId` como cadenas no vacías; conserva la validación de `id`, `name`, `price`, `currency`, `stock`, `description`, `sellerAccountId`, `category` e `images`.
- `isPublication` de `getPublications` exige `slug` y `publicId` como cadenas no vacías en cada item; conserva el resto de validaciones y la query actual.
- Los errores, `404 → null` del detalle, abortos y credenciales `omit` no cambian.

**Cubre:** RF-4, RF-5, RF-13, RF-14, RF-17, RF-31, RF-33, RF-34, RF-35.

## Hooks de resolución

### `useShop`

`src/app/views/ShopScope/hooks/use-shop/use-shop.ts`:

```ts
function useShop(shopSlug: string | undefined): {
  state: ShopState;
  retry: () => void;
};
```

Comportamiento:

1. Si `shopSlug` es `undefined`, vacío o `isUuidIdentifier(shopSlug)` es `true`, devuelve `not-found` sin ejecutar `fetch`.
2. Llama `getPublicShopBySlug({ shopSlug, signal })`.
3. `null` → `not-found`; rechazo no abortado → `error`; aborto se ignora.
4. La clave de solicitud usa `shopSlug` e intento, de modo que una respuesta vieja no pisa a la actual.
5. `retry` incrementa el intento y vuelve a `loading`.
6. El cleanup aborta la lectura al cambiar de `shopSlug` o al desmontar.
7. No hay polling ni revalidación automática.

**Cubre:** RF-12, RF-30, RF-32, RF-34, RF-35.

### `usePublicationDetail`

`src/app/views/PublicationDetail/hooks/use-publication-detail/use-publication-detail.ts`:

```ts
function usePublicationDetail(
  productRef: string | undefined,
  { withShop = true }: UsePublicationDetailOptions = {},
): {
  state: PublicationDetailState;
  retry: () => void;
};
```

Comportamiento:

1. Si `productRef` es `undefined`, vacío o `isUuidIdentifier(productRef)` es `true`, devuelve `not-found` sin ejecutar `fetch`.
2. Llama `getPublication({ productRef, signal })`.
3. `null` → `not-found`; rechazo no abortado → `error`; aborto se ignora.
4. Cuando hay publicación y `withShop` es `true`, dispara `getPublicShopByAccount({ sellerAccountId, signal })` en un efecto separado con su propio `AbortController`.
5. La tienda exitosa se guarda; `null`, rechazo o aborto de tienda dejan `shop: null` sin afectar el estado `success` de la publicación.
6. `retry` incrementa el intento y vuelve a `loading`; publicación y tienda se vuelven a consultar.
7. Cada lectura usa una clave por `productRef`, intento y (para tienda) `sellerAccountId`; las respuestas viejas se descartan.
8. El cleanup aborta ambas lecturas al cambiar `productRef` o al desmontar.

**Cubre:** RF-14, RF-15, RF-31, RF-33, RF-34, RF-35.

## Vistas y flujo de redirección

### `ShopScope`

`src/app/views/ShopScope/ShopScope.tsx`:

1. Lee `shopSlug` con `useParams<{ shopSlug: string }>()` y llama `useShop(shopSlug)`.
2. Si `state.status === 'not-found'` (incluye UUID, `404` o `400`), renderiza `<Navigate to="/" replace />` para catálogo y detalle anidado; cubre tienda inexistente y UUID.
3. Si `state.status === 'success'`, calcula `canonicalShopSlug = buildShopSlug(state.shop)`. Si `shopSlug` recibido no coincide, renderiza:
   - `pathname = replaceShopSlugInPath(location.pathname, canonicalShopSlug)`;
   - `<Navigate to={{ pathname, search: location.search, hash: location.hash }} replace state={location.state} />`.
   Así el catálogo va a `/shop/{shopSlugVigente}` con sus parámetros y el detalle va a `/shop/{shopSlugVigente}/publication/{productRef}` conservando la publicación solicitada.
4. Si el slug es canónico, continúa con el comportamiento actual: `themeEnabled`, publicación de `ShopChrome` al `Layout`, cleanup del tema al salir y `<Outlet>` con `{ state, retry, setThemeEnabled }`.
5. El reinicio de `themeEnabled` se hace por cambio de `shopSlug` (antes `sellerAccountId`).
6. No muestra contenido del slug incorrecto mientras redirige; el estado de carga existente permanece visible hasta resolver o redirigir.
7. No cambia `document.title` ni el favicon.

**Cubre:** RF-12, RF-21, RF-22, RF-25, RF-29, RF-30, RF-32, RF-34, RF-36, RF-38.

### `SellerShop`

`src/app/views/SellerShop/SellerShop.tsx`:

1. Consume `ShopOutletContext`; la redirección por tienda no encontrada queda centralizada en `ShopScope`.
2. En `success`, pasa a `CatalogResults`:
   - `sellerAccountId={state.shop.sellerAccountId}` para la consulta de publicaciones y la agrupación por categoría;
   - `shopSlug={buildShopSlug(state.shop)}` para armar enlaces canónicos.
3. Conserva `ShopStatus` para loading/error, `ShopDescription` al pie y el idioma visual actual.
4. No usa el `shopSlug` recibido en la URL para el enlace: usa el canónico derivado de la tienda resuelta.

**Cubre:** RF-7, RF-13, RF-16, RF-34, RF-35, RF-36.

### `CatalogResults` y tarjetas

- `CatalogResults` recibe `{ sellerAccountId?: string; shopSlug?: string; emptyCatalog }`.
- `from: CatalogLocation` pasa a `{ shopSlug: shopSlug ?? null, name, page, size }`.
- `usePublications` sigue recibiendo `sellerAccountId` (sin cambios); paginación, búsqueda, canonicalización de `page` y agrupación se conservan.
- `ProductCard` calcula `productRef = buildProductRef(product)` y:
  - si `from.shopSlug !== null`: `buildShopPublicationPath(from.shopSlug, productRef)`;
  - si `from.shopSlug === null`: `buildPublicationPath(productRef)`.
- El enlace conserva `state={{ from }}`, `aria-label`, activación con Enter/Espacio y foco visible.
- `ProductGrid` y `ProductCategoryGroups` solo transportan el nuevo tipo `CatalogLocation`.

**Cubre:** RF-6, RF-7, RF-11, RF-13, RF-36, RF-37.

### `ProductSearch`

- Los patrones pasan a `SHOP_DETAIL_PATH = '/shop/:shopSlug/publication/:productRef'` y `SHOP_PATH = '/shop/:shopSlug'`.
- `readShopSlug(pathname)` devuelve el `shopSlug` de la ruta de tienda o `null` fuera de ella.
- La casilla «Solo tienda» sigue apareciendo solo cuando hay `shopSlug`; su comportamiento marcado/desmarcado no cambia.
- Al enviar con la casilla marcada, navega a `buildShopPath(shopSlug)` con `buildCatalogSearchParams({ name: term, page: 1, size })`; la búsqueda conserva término, página y tamaño.
- Al enviar fuera de tienda o con la casilla desmarcada, navega a `/` con los mismos parámetros.
- Un envío sobre una URL con slug no canónico navega con el slug recibido y `ShopScope` redirige al canónico conservando la query.

**Cubre:** RF-10, RF-11, RF-36.

### `PublicationDetail` global

`src/app/views/PublicationDetail/PublicationDetail.tsx`:

1. Lee `productRef` con `useParams<{ productRef: string }>()`.
2. Llama `usePublicationDetail(productRef)`.
3. Calcula `from = readCatalogReturnState(location.state)` y `backHref = resolveBackHref(from, null)`.
4. Cuando `state.status === 'success'` y `isCanonicalProductRef(productRef, state.publication)` es `false`, redirige con:
   - `pathname = buildPublicationPath(buildProductRef(state.publication))`;
   - `<Navigate to={{ pathname, search: location.search, hash: location.hash }} replace state={location.state} />`.
5. Un `productRef` igual a `{publicId}` se considera canónico (`isCanonicalProductRef` devuelve `true`) y muestra el detalle sin redirigir.
6. El resto de estados (`loading`, `not-found`, `error`, `success`) y la acción «Volver al catálogo» se conservan; el enlace de vuelta usa el contexto validado o `/`.
7. No renderiza contenido parcial mientras no se resuelve la publicación; un UUID cae directamente en `not-found` sin fetch.

**Cubre:** RF-3, RF-4, RF-5, RF-14, RF-15, RF-17, RF-23, RF-27, RF-28, RF-29, RF-31, RF-33, RF-34, RF-35, RF-38, RF-39.

### `ShopPublicationDetail`

`src/app/views/ShopPublicationDetail/ShopPublicationDetail.tsx`:

1. Lee `{ shopSlug, productRef }` de `useParams`.
2. Consume `shopState`, `retryShop` y `setThemeEnabled` de `ShopOutletContext`.
3. Llama `usePublicationDetail(productRef, { withShop: false })`.
4. `shop = shopState.status === 'success' ? shopState.shop : null`.
5. `isMismatch = state.status === 'success' && shop !== null && state.publication.sellerAccountId !== shop.sellerAccountId`; si es verdadero, muestra publicación no encontrada y desactiva el tema (`setThemeEnabled(false)`), como hoy.
6. Si el estado de tienda es `error`, la página de detalle sigue operativa sin bloque de tienda y con el respaldo visual existente; si la tienda está en carga, el detalle conserva su estado de carga.
7. Calcula `canonicalShopSlug = shop !== null ? buildShopSlug(shop) : shopSlug` y `backHref = resolveBackHref(from, canonicalShopSlug)`; el retorno por defecto apunta a la tienda actual y conserva búsqueda, página y tamaño cuando `from` existe.
8. Cuando `state.status === 'success'` y no hay `isMismatch`, si `isCanonicalProductRef(productRef, state.publication)` es `false`, redirige con `replace` a:
   - `pathname = buildShopPublicationPath(canonicalShopSlug, buildProductRef(state.publication))`;
   - `search` y `hash` actuales y `state={location.state}`.
9. Un `productRef` en formato `{publicId}` se considera canónico y muestra el detalle sin redirigir.
10. Un `productRef` UUID cae en `not-found` sin fetch; una tienda con UUID ya fue redirigida a `/` por `ShopScope`.
11. Se conserva la acción «Volver al catálogo» en todos los estados y no se toca `document.title`.

**Cubre:** RF-2, RF-4, RF-5, RF-9, RF-14, RF-17, RF-18, RF-19, RF-20, RF-24, RF-27, RF-28, RF-29, RF-31, RF-33, RF-34, RF-35, RF-36, RF-38, RF-39.

### `PublicationShop` y contenido del detalle

- `PublicationDetailContent` sigue recibiendo `publication` y `shop`; ya no pasa `sellerAccountId` a `PublicationShop`.
- `PublicationShop` recibe `{ shop: PublicShop | null }`.
- Si `shop !== null`, arma `shopPath = buildShopPath(buildShopSlug(shop))` y renderiza el mismo `<Link>` con nombre accesible «Ver tienda <nombre>», foco visible y área de 44 px.
- Si `shop === null`, no renderiza nada.
- El detalle global obtiene `shop` con `getPublicShopByAccount`; el anidado usa el `shop` resuelto por `ShopScope`, por lo que el enlace del bloque apunta a la URL canónica vigente en ambos casos.

**Cubre:** RF-8, RF-16, RF-36.

### `catalog-location`

`src/app/shared/lib/catalog-location/catalog-location.ts`:

```ts
type CatalogLocation = CatalogSearchQuery & {
  shopSlug: string | null;
};

function buildCatalogHref(location: CatalogLocation): string;
function readCatalogReturnState(state: unknown): CatalogLocation | null;
function resolveBackHref(from: CatalogLocation | null, shopSlug: string | null): string;
```

Comportamiento:

1. `buildCatalogPath(shopSlug)` devuelve `/` si es `null` y `buildShopPath(shopSlug)` si existe.
2. `buildCatalogSearchParams` conserva las reglas actuales de `name`, `page` y `size`.
3. `readCatalogReturnState` valida `{ from: { shopSlug, name, page, size } }`: `shopSlug` es `null` o cadena no vacía; `name`, `page` y `size` conservan las validaciones actuales. Cualquier forma inválida devuelve `null`.
4. `resolveBackHref(from, currentShopSlug)` arma el href con el `shopSlug` del contexto actual; si `from` existe, conserva `name`, `page` y `size`; si no existe, usa página 1, tamaño por defecto y sin término. En el detalle anidado el contexto actual es la tienda canónica resuelta.
5. `CatalogResults`, `ProductCard`, `PublicationDetail` y `ShopPublicationDetail` usan esta utilidad; se actualizan todas las pruebas y fixtures que usaban `sellerAccountId` en `CatalogLocation`.

**Cubre:** RF-9, RF-11, RF-29.

## Estados y mensajes

| Estado | Condición | Render |
| --- | --- | --- |
| Tienda cargando | `ShopScope`/`useShop` en `loading` | `ShopStatus` de carga existente; sin contenido parcial. |
| Tienda inexistente | `shopSlug` UUID, `404` o `400` | `ShopScope` redirige con `replace` a `/`. |
| Tienda con error | `useShop` en `error` | `ShopStatus` de error con «Reintentar tienda»; la URL se mantiene. |
| Tienda con slug anterior | `state.success` y slug distinto del canónico | Redirección con `replace` a URL canónica conservando path hijo, query, hash y estado. |
| Detalle cargando | `usePublicationDetail` en `loading` | `PublicationDetailStatus` de carga existente; enlace de vuelta disponible. |
| Detalle con UUID | `productRef` UUID en global o anidado | `PublicationDetailStatus` de publicación no encontrada sin fetch. |
| Detalle con slug anterior | publicación resuelta y `productRef` no canónico | Redirección con `replace` a URL canónica conservando contexto y estado. |
| Detalle con `{publicId}` | publicación resuelta con `productRef` igual a `publicId` | Contenido normal sin redirección. |
| Detalle inexistente o no visible | `getPublication` devuelve `null` | Publicación no encontrada en contexto global o de tienda. |
| Detalle con error | `usePublicationDetail` en `error` | `PublicationDetailStatus` de error con «Reintentar». |
| Detalle de otro vendedor | publicación resuelta con `sellerAccountId` distinto al de la tienda | Publicación no encontrada dentro de la tienda y sin tema de tienda. |
| Detalle correcto | `success` y pertenencia válida | `PublicationDetailContent` existente; el bloque de tienda enlaza a `/shop/{shopSlug}` canónico. |
| Catálogo de tienda | `ShopScope` exitoso y slug canónico | `SellerShop` con `CatalogResults` filtrando por `sellerAccountId` y enlazando con `shopSlug` canónico; tema, descripción y estados actuales. |
| Catálogo global | ruta `/` | `Storefront` sin tema, sin filtro de vendedor y sin agrupación; enlaces globales canónicos. |

- No se agregan mensajes nuevos: se reutilizan los componentes y copias existentes.
- Las redirecciones no muestran contenido del slug no canónico ni dejan estados intermedios permanentes.

**Cubre:** RF-19, RF-20, RF-21, RF-22, RF-23, RF-24, RF-27, RF-29, RF-30, RF-31, RF-32, RF-33, RF-34, RF-35, RF-36, RF-37.

## Accesibilidad, responsive y rendimiento

- Los enlaces existentes conservan nombres accesibles, HTML semántico, foco visible, área mínima de 44 px y activación por teclado; no hay cambios visuales ni de layout.
- Las redirecciones canónicas usan `replace`, por lo que no agregan entradas al historial y no recargan el documento; `Layout`, header y `AccountSession` permanecen montados.
- Los segmentos de URL se codifican con `encodeURIComponent`; `replaceShopSlugInPath` solo reemplaza el segmento de tienda para no romper `productRef` ni query.
- Los estados de carga, error y no encontrada mantienen `role="status"`/`role="alert"` y los textos en español actuales.
- La resolución usa un solo fetch de tienda por `shopSlug`/intento y un solo fetch de publicación por `productRef`/intento; el detalle global usa un fetch de tienda por cuenta. No hay N+1 ni polling.
- `AbortController` cancela lecturas al cambiar de ruta o desmontar; las claves de solicitud descartan respuestas viejas.
- Imports directos, sin barrels nuevos, sin componentes definidos dentro de componentes y sin dependencias nuevas.
- No se modifican `src/styles.css`, tokens visuales, `document.title` ni favicon.
- Solo se consume `VITE_API_BASE_URL`; no se agregan secretos ni telemetría.

**Cubre:** Requisitos no funcionales y RF-29, RF-34, RF-35, RF-36, RF-37, RF-38, RF-39.

## Estrategia de pruebas

| Nivel | Archivos | Qué verifica |
| --- | --- | --- |
| Utilidad de URLs | `storefront-urls.test.ts` | Detección de UUID (mayúsculas/minúsculas, formato inválido), construcción de `shopSlug`/`productRef`, paths codificados, canonicalidad exacta, `{publicId}` sin slug aceptado, reemplazo de segmento de tienda preservando path hijo y query fuera de la utilidad. |
| Cliente tienda por slug | `get-public-shop-by-slug.test.ts` | URL `/accounts/shops/{shopSlug}` codificada, `credentials: 'omit'`, 200 válido con nuevos campos, 404/400 → `null`, 5xx, JSON inválido, campos faltantes/inválidos y aborto. |
| Cliente tienda por cuenta | `get-public-shop-by-account.test.ts` | URL `/accounts/shops/by-account/{sellerAccountId}` codificada, `credentials: 'omit'`, 200 válido, 404 → `null`, 5xx, JSON inválido, forma inválida y aborto. |
| Validación compartida | `validators.test.ts` (cuenta) | `sellerAccountId`, `slug` y `publicId` obligatorios no vacíos; resto de la forma de tienda validado igual que antes. |
| Clientes catálogo | `get-publication.test.ts`, `get-publications.test.ts` | `productRef` en path codificado; validación de `slug`/`publicId` en detalle e items; 404 → `null`; query y errores existentes conservados; aborto. |
| Hook tienda | `use-shop.test.tsx` | `shopSlug` válido, UUID sin `fetch` → `not-found`, `404` → `not-found`, `error`, reintento, aborto al cambiar de slug/desmontar y clave por `shopSlug` + intento. |
| Hook detalle | `use-publication-detail.test.tsx` | `productRef` válido, UUID sin `fetch` → `not-found`, `404` → `not-found`, error, reintento, tienda global por cuenta, tienda tolerante a fallos, cambio de `productRef`, abortos y `withShop: false`. |
| Ámbito de tienda | `ShopScope.test.tsx`, `ShopScope.integration.test.tsx` | Resolución por `shopSlug`, redirección con `replace` al slug canónico de catálogo y detalle anidado conservando path hijo/query/state, sin redirección cuando ya es canónico, tienda UUID/404 → `/`, tema y limpieza al salir. |
| Catálogo de tienda | `SellerShop.test.tsx`, `SellerShop.integration.test.tsx` | `CatalogResults` recibe `sellerAccountId` resuelto y `shopSlug` canónico; búsqueda, paginación, agrupación, descripción y estados preservados; tarjetas enlazan a URL canónica anidada. |
| Tarjeta | `ProductCard.test.tsx` | Enlace global `/publication/{slug}-{publicId}`, enlace de tienda `/shop/{shopSlug}/publication/{slug}-{publicId}`, `from` con `shopSlug`, Enter/Espacio, foco y nombre accesible. |
| Ubicación de catálogo | `catalog-location.test.ts` | `CatalogLocation` con `shopSlug`, build de href global/tienda, lectura de `state.from` válido e inválido, retorno por defecto a tienda actual y conservación de `name/page/size`. |
| Buscador | `ProductSearch.test.tsx` | Detección de `/shop/:shopSlug` y `.../publication/:productRef`, casilla visible y marcada, envío a tienda con `shopSlug` y parámetros, envío global, término vacío y límite de 100. |
| Detalle global | `PublicationDetail.test.tsx`, `PublicationDetail.integration.test.tsx` | `productRef` en params, redirección `replace` por slug anterior conservando `state`, `{publicId}` sin redirección, UUID sin fetch → no encontrada, tienda por cuenta, bloque de tienda enlaza a `/shop/{shopSlug}` canónico, retorno al catálogo. |
| Detalle anidado | `ShopPublicationDetail.test.tsx` | `productRef` y `shopSlug` en params, redirección por slug anterior de producto con `replace`, pertenencia contra `shop.sellerAccountId`, publicación de otro vendedor → no encontrada y sin tema, UUID → no encontrada, retorno canónico a la tienda, tienda en error mantiene detalle operativo. |
| Contenido compartido | `PublicationDetailContent.test.tsx`, `PublicationShop.test.tsx` | Enlace canónico a `/shop/{shopSlug}`, nombre accesible, ausencia de render sin tienda, contenido y categoría sin cambios. |
| Regresión de fixtures | Pruebas existentes que tipan `PublicShop`, `Publication`, `PublicationDetail`, `CatalogLocation` y rutas (`ShopScope`, `SellerShop`, `PublicationDetail`, `ShopPublicationDetail`, `ProductCard`, `ProductGrid`, `CatalogResults`, `Storefront`, `Layout`, `AccountSession`) | Todos los fixtures incorporan `sellerAccountId`, `slug`, `publicId` y `shopSlug` según corresponda; se actualizan mocks de clientes eliminados y rutas de prueba a nuevos params. |
| Integración | Pruebas de router | Enlaces de tarjetas global/tienda, bloque de tienda, buscador y volver; slug anterior de tienda/producto redirige `replace`; UUID no resuelve; detalle anidado valida pertenencia; tema y descripción se conservan. |

- Se mantienen strings esperados explícitos en los tests de contrato para los campos nuevos y para los mensajes existentes.
- Cobertura mínima exigida por el repo: 90 % de líneas (`npm run coverage:check`).
- Verificación final con `npm run verify` (lint, cobertura con umbral y build de producción).

## Trazabilidad de RF

| RF | Cobertura técnica |
| --- | --- |
| RF-1 | Ruta `shop/:shopSlug` bajo `Layout` en `routes.tsx`; `buildShopSlug`. |
| RF-2 | Ruta hija `shop/:shopSlug/publication/:productRef` en `routes.tsx`. |
| RF-3 | Ruta global `publication/:productRef` en `routes.tsx`. |
| RF-4 | `buildProductRef` y `isCanonicalProductRef`; `getPublication` recibe `productRef`; `productRef` con slug se resuelve. |
| RF-5 | `isCanonicalProductRef` acepta `product.publicId`; `getPublication` envía el `productRef` recibido; el detalle lo muestra sin redirigir. |
| RF-6 | `ProductCard` usa `buildPublicationPath(buildProductRef(product))` cuando `from.shopSlug === null`. |
| RF-7 | `ProductCard` usa `buildShopPublicationPath(from.shopSlug, buildProductRef(product))` en catálogo de tienda. |
| RF-8 | `PublicationShop` usa `buildShopPath(buildShopSlug(shop))`. |
| RF-9 | `ShopPublicationDetail` y `catalog-location.resolveBackHref` arman `/shop/{shopSlug}` canónico; `CatalogLocation` guarda `shopSlug`. |
| RF-10 | `ProductSearch` detecta `shopSlug` y navega con `buildShopPath(shopSlug)`. |
| RF-11 | `ProductSearch` y `CatalogResults` conservan `buildCatalogSearchParams`/`readCatalogSearch`; `CatalogLocation` transporta `shopSlug`, `name`, `page` y `size`. |
| RF-12 | `ShopScope` lee `shopSlug`; `useShop` llama `getPublicShopBySlug`; `getPublicShopBySlug` arma `/accounts/shops/{shopSlug}`. |
| RF-13 | `SellerShop` pasa `state.shop.sellerAccountId` a `CatalogResults` y `usePublications`/`getPublications`. |
| RF-14 | `PublicationDetail` y `ShopPublicationDetail` pasan `productRef`; `usePublicationDetail` llama `getPublication`; `getPublication` arma `/catalog/publication/{productRef}`. |
| RF-15 | `usePublicationDetail` obtiene tienda con `getPublicShopByAccount`; el cliente arma `/accounts/shops/by-account/{sellerAccountId}`. |
| RF-16 | `PublicShop` incluye `sellerAccountId`, `slug`, `publicId`; validadores compartidos; `buildShopSlug`, `PublicationShop`, pertenencia y filtro usan esos campos. |
| RF-17 | `Publication` y `PublicationDetail` incluyen `slug` y `publicId`; validadores de `getPublications`/`getPublication`; `buildProductRef` y `isCanonicalProductRef`. |
| RF-18 | `ShopPublicationDetail` compara `publication.sellerAccountId` con `shop.sellerAccountId` de la tienda resuelta. |
| RF-19 | Si `isMismatch`, `ShopPublicationDetail` renderiza `PublicationDetailStatus` de no encontrada. |
| RF-20 | Si `isMismatch`, `ShopPublicationDetail` llama `setThemeEnabled(false)` y `ShopScope` publica el tema suprimido. |
| RF-21 | `ShopScope` compara `shopSlug` con `buildShopSlug(state.shop)`; `<Navigate replace>` a `replaceShopSlugInPath` conservando `search`, `hash` y `state`. |
| RF-22 | `replaceShopSlugInPath` conserva el sufijo `/publication/{productRef}`; `ShopScope` redirige con `replace` preservando `search`, `hash` y `state`. |
| RF-23 | `PublicationDetail` compara `productRef` con `isCanonicalProductRef` y redirige con `replace` a `buildPublicationPath(buildProductRef(publication))` conservando `search`, `hash` y `state`. |
| RF-24 | `ShopPublicationDetail` compara `productRef` con `isCanonicalProductRef` y redirige con `replace` a `buildShopPublicationPath(canonicalShopSlug, buildProductRef(publication))` conservando `search`, `hash` y `state`. |
| RF-25 | `getPublicShopBySlug` envía el `shopSlug` recibido (posible slug anterior) y la API resuelve por `publicId`; `ShopScope` canonicaliza con `replace`. |
| RF-26 | `getPublication` envía el `productRef` recibido (posible slug anterior) y la API resuelve por `publicId`; las vistas canonicalizan con `replace`. |
| RF-27 | `isCanonicalProductRef` devuelve `true` para `product.publicId`; las vistas muestran el detalle sin redirigir. |
| RF-28 | `isCanonicalShopSlug` e `isCanonicalProductRef` devuelven `true` cuando el recibido coincide con el vigente; las vistas no renderizan `<Navigate>`. |
| RF-29 | Todos los `<Navigate>` usan `replace state={location.state}` y conservan `search`/`hash`; `readCatalogReturnState`/`resolveBackHref` mantienen búsqueda, página y tamaño. |
| RF-30 | `useShop` devuelve `not-found` sin fetch para `isUuidIdentifier(shopSlug)`; `ShopScope` redirige a `/`. |
| RF-31 | `usePublicationDetail` devuelve `not-found` sin fetch para `isUuidIdentifier(productRef)`; ambas vistas muestran publicación no encontrada. |
| RF-32 | `getPublicShopBySlug` mapea `404`/`400` a `null`; `useShop` pasa a `not-found` y `ShopScope` redirige a `/`. |
| RF-33 | `getPublication` mapea `404` a `null`; `usePublicationDetail` pasa a `not-found`; las vistas muestran publicación no encontrada. |
| RF-34 | Ambos hooks devuelven `loading` mientras resuelven y las vistas usan los componentes de estado existentes; `ShopScope` no renderiza contenido con slug incorrecto. |
| RF-35 | Ambos hooks mantienen estado `error` y `retry`; `ShopStatus` y `PublicationDetailStatus` conservan mensajes y acciones de reintento; la tienda del detalle global sigue siendo tolerante a fallos. |
| RF-36 | `SellerShop` conserva `CatalogResults`, `CatalogLocation`, `ShopDescription`, tema de `ShopScope` y búsqueda de `ProductSearch` adaptados a `shopSlug`; `CatalogResults` mantiene paginación, página y estados. |
| RF-37 | `Storefront` no pasa `sellerAccountId` ni `shopSlug`; `CatalogResults` mantiene rama sin agrupación y `Layout` sin tema cuando no hay tienda. |
| RF-38 | No se modifica `document.title` ni favicon en `routes.tsx`, `Layout`, `ShopScope` ni vistas; pruebas de regresión. |
| RF-39 | Rutas bajo `Layout` sin guardia de sesión; clientes con `credentials: 'omit'`; apertura y recarga directa cubiertas por pruebas de vistas. |

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Deriva entre el contrato cross-repo y la validación estricta al agregar `sellerAccountId`, `slug` y `publicId`. | Validar exactamente la forma acordada; pruebas de contrato explícitas en ambos clientes de cuenta y en catálogo; coordinar el despliegue de los contratos antes que el storefront. |
| Bucle de redirecciones canónicas. | Comparar el slug recibido con el canónico derivado de la respuesta (`buildShopSlug`/`buildProductRef`); `isCanonicalProductRef` acepta `{publicId}` como alias válido; probar ida y vuelta con `replace`. |
| Pérdida de `state.from` o de query al redirigir y romper «Volver al catálogo». | Todas las redirecciones usan `<Navigate replace state={location.state}>` conservando `search` y `hash`; pruebas de integración de retorno con búsqueda, página y tamaño. |
| Doble codificación o rotura de `productRef` al reemplazar el slug de tienda. | `replaceShopSlugInPath` reemplaza solo el segundo segmento y conserva el sufijo ya codificado; pruebas con slugs con caracteres especiales. |
| La ruta de tienda ya no trae `sellerAccountId` y el catálogo consulta el vendedor equivocado. | `SellerShop` solo monta `CatalogResults` en `success` y pasa `state.shop.sellerAccountId`; prueba de integración de listado y búsqueda con tienda resuelta. |
| El detalle anidado no puede validar pertenencia si la tienda falla o está cargando. | La pertenencia se evalúa cuando la tienda está resuelta; si la tienda está en error, se conserva el comportamiento operativo sin tema y sin bloque de tienda; pruebas de ambos casos. |
| Fixtures y pruebas existentes tipan `PublicShop`, `Publication`, `PublicationDetail` o `CatalogLocation` con la forma anterior. | Actualizar todos los fixtures con los campos nuevos y `shopSlug` en la misma tarea de contratos; ejecutar suite completa y typecheck. |
| Se elimina el cliente `get-public-shop` y quedan imports o mocks huérfanos. | Reemplazar todos los imports/mocks por los dos clientes nuevos y verificar con lint/typecheck; no dejar exports sin uso. |
| URL con UUID sigue mostrando contenido por una API permisiva. | Guardia `isUuidIdentifier` en ambos hooks antes del fetch; pruebas explícitas de que el cliente API no se llama con UUID. |
| `Document.title`, favicon o tema cambian por las nuevas rutas. | Mantener `Layout` y componentes de tema sin cambios de contrato; pruebas de regresión de título y tema en `ShopScope`, `SellerShop` y detalles. |
| Cobertura insuficiente en ramas de canonicalización, UUID y pertenencia. | Pruebas directas de `storefront-urls`, clientes, hooks y vistas para cada rama; `npm run coverage:check`. |

## Verificación

- `npm test` (unitarios, lint y build de producción).
- `npm run coverage` y `npm run coverage:check` (mínimo 90 % de líneas).
- `npm run verify` como cierre completo.
- Comprobación manual en 320 px, tablet y escritorio:
  - Catálogo de tienda en `/shop/{shopSlug}`; detalle dentro de tienda en `/shop/{shopSlug}/publication/{productRef}`; detalle global en `/publication/{productRef}`.
  - Tarjetas del catálogo global y de tienda, bloque de tienda del detalle global, acción «Volver al catálogo» y búsqueda dentro de la tienda usando URLs canónicas.
  - URL con slug anterior de tienda en catálogo y detalle anidado: redirige con `replace` conservando publicación, query y retorno.
  - URL con slug anterior de producto en detalle global y anidado: redirige con `replace` conservando estado de retorno.
  - URL con `productRef` `{publicId}` sin slug: muestra el detalle en el contexto correcto.
  - URL con `shopSlug` UUID: redirige al catálogo global; URL con `productRef` UUID: muestra publicación no encontrada sin consultar la API.
  - Detalle anidado con publicación de otro vendedor: publicación no encontrada y sin tema de tienda.
  - Catálogo de tienda con búsqueda, paginación, tamaño de página, tema, logo, descripción y agrupación por categoría sin regresiones.
  - Catálogo global sin tema, sin filtro de vendedor y sin agrupación; título de pestaña y favicon intactos.
- Navegación por teclado y foco visible en tarjetas, bloque de tienda, buscador, acciones de retorno y reintentos.

## Fuera de alcance

- Generar o calcular slugs o `public_id` de tiendas y publicaciones (responsabilidad de `fes-account-api` y `fes-catalog-api`).
- Editar tiendas, nombres o slugs de publicaciones desde el storefront (responsabilidad de `fes-panel-web`).
- Modificar los contratos de API de `fes-account-api` o `fes-catalog-api`.
- Modificar `fes-account-api`, `fes-catalog-api`, `fes-panel-web` o `fes-infra`.
- Resolver o redirigir identificadores con formato UUID de URLs anteriores.
- Implementar redirecciones HTTP en el servidor o en nginx.
- Cambiar el título de la pestaña, el favicon o el `document.title`.
- Rediseño general del storefront, del header, de las tarjetas, del detalle o del lenguaje visual.
- Cambiar el comportamiento de búsqueda, paginación, agrupación por categoría, tema, logo o descripción de tienda.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Autenticación, Keycloak u otros flujos de negocio no descritos en esta spec.
