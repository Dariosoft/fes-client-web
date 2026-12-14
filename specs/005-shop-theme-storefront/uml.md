# UML 005 — Tema, logo y contexto de tienda en el storefront

Diagramas del desarrollo planificado para `client-web`. Reflejan los archivos, rutas,
contratos y flujos de `spec.md`, `plan.md` y `tasks.md`. Los identificadores de Mermaid
conservan los nombres reales previstos en el código. No se inventan capas ni servicios
fuera de este repositorio.

## Estructura de módulos

```text
src/app/
├── shared/
│   ├── api/
│   │   ├── account/
│   │   │   ├── constants.ts                    # ACCOUNT_PATHS.publicShop
│   │   │   ├── types.ts                        # PublicShop + cinco colores + logo
│   │   │   └── get-public-shop/
│   │   │       ├── get-public-shop.ts          # valida tema, logo y 404/400 → null
│   │   │       └── get-public-shop.test.ts
│   │   └── catalog/
│   │       ├── constants.ts                    # CATALOG_PATHS.publication
│   │       ├── types.ts                        # PublicationDetail + sellerAccountId
│   │       └── get-publication/                # sin cambios de contrato
│   ├── components/
│   │   ├── AccountSession/                     # existente
│   │   ├── CatalogResults/
│   │   │   ├── CatalogResults.tsx              # from con sellerAccountId
│   │   │   ├── ProductGrid/ProductGrid.tsx
│   │   │   └── ProductCard/ProductCard.tsx     # detalle anidado o global
│   │   └── PublicationDetailContent/           # promovido desde views/PublicationDetail
│   │       ├── PublicationDetailContent.tsx
│   │       ├── constants.ts
│   │       ├── PublicationGallery/
│   │       ├── PublicationDetailStatus/
│   │       └── PublicationShop/
│   ├── config/
│   │   ├── api-base-url.ts                     # VITE_API_BASE_URL
│   │   ├── catalog-search.ts                   # CATALOG_PAGE_SIZE, normalización
│   │   └── shop-chrome.ts                      # ShopChrome + LayoutOutletContext + ShopOutletContext
│   └── lib/
│       ├── catalog-location/
│       │   ├── catalog-location.ts             # sellerAccountId + resolveBackHref
│       │   ├── catalog-location.test.ts
│       │   └── read-catalog-search.ts
│       └── shop-theme/
│           ├── shop-theme.ts                   # contraste WCAG + variables CSS
│           └── shop-theme.test.ts
└── views/
    ├── Layout/
    │   ├── Layout.tsx                          # tema, tokens de header, logo y marca
    │   ├── Layout.test.tsx
    │   └── ProductSearch/ProductSearch.tsx     # alcance tienda/detalle anidado
    ├── Storefront/                             # ruta global, sin tema
    ├── SellerShop/
    │   ├── SellerShop.tsx                      # ShopOutletContext + descripción al pie
    │   ├── SellerShop.test.tsx
    │   ├── ShopDescription/ShopDescription.tsx
    │   └── components/ShopStatus/ShopStatus.tsx
    ├── ShopScope/
    │   ├── ShopScope.tsx                       # lectura única + shop/themeEnabled
    │   ├── ShopScope.test.tsx
    │   ├── ShopScope.integration.test.tsx
    │   └── hooks/use-shop/use-shop.ts
    ├── ShopPublicationDetail/
    │   ├── ShopPublicationDetail.tsx           # detalle anidado + pertenencia
    │   └── ShopPublicationDetail.test.tsx
    └── PublicationDetail/
        ├── PublicationDetail.tsx               # detalle global sin tema
        └── PublicationDetail.test.tsx
```

## Rutas

| Ruta | Vista | Layout | Params de URL | Tema |
| --- | --- | --- | --- | --- |
| `/` | `Storefront` | `Layout` | `name`, `page`, `size` | No |
| `/publication/:id` | `PublicationDetail` | `Layout` | `id` | No |
| `/shop/:sellerAccountId` | `ShopScope` → `SellerShop` | `Layout` | `sellerAccountId`, `name`, `page`, `size` | Sí |
| `/shop/:sellerAccountId/publication/:id` | `ShopScope` → `ShopPublicationDetail` | `Layout` | `sellerAccountId`, `id` | Sí, si la publicación pertenece a la tienda |

`routes.tsx` registra `shop/:sellerAccountId` como padre con hijos `index` y
`publication/:id`. El header, la marca, `ProductSearch`, `AccountSession` y el `<Outlet />`
permanecen montados entre rutas; solo cambia el contenido.

## Composición de componentes, hooks y clientes

```mermaid
flowchart TB
  Main["main.tsx<br/>createRoot + StrictMode"] --> App["App<br/>RouterProvider"]
  App --> Routes["routes.tsx<br/>createBrowserRouter"]
  Routes --> Layout["Layout<br/>header sticky + Outlet"]

  Layout --> Chrome["Estado chrome<br/>ShopChrome { shop, themeEnabled }"]
  Layout --> ThemeVars["buildShopThemeVariables<br/>variables CSS"]
  Layout --> Brand["Marca<br/>chrome.shop?.name ?? 'Friendly E-Shop'"]
  Layout --> Logo["Logo<br/>chrome.shop?.logo ?? /favicon.svg"]
  Layout --> Search["ProductSearch"]
  Layout --> Account["AccountSession"]
  Layout --> Storefront["Storefront<br/>ruta /"]
  Layout --> Detail["PublicationDetail<br/>ruta /publication/:id"]
  Layout --> Scope["ShopScope<br/>ruta /shop/:sellerAccountId"]

  Scope --> ShopHook["useShop"]
  Scope --> ScopeChrome["setShopChrome<br/>{ shop, themeEnabled }"]
  ScopeChrome --> Chrome
  Scope --> SellerShop["SellerShop<br/>index"]
  Scope --> NestedDetail["ShopPublicationDetail<br/>publication/:id"]
  Scope --> Context["ShopOutletContext<br/>state · retry · setThemeEnabled"]

  SellerShop --> Context
  NestedDetail --> Context
  SellerShop --> CatalogResults["CatalogResults"]
  SellerShop --> ShopDescription["ShopDescription<br/>footer"]
  CatalogResults --> ReadSearch["readCatalogSearch"]
  CatalogResults --> BuildParams["buildCatalogSearchParams"]
  CatalogResults --> PubHook["usePublications"]
  CatalogResults --> Grid["ProductGrid"]
  Grid --> Card["ProductCard"]
  Card --> Link["Link<br/>anidado o global"]

  Detail --> SharedContent["PublicationDetailContent"]
  NestedDetail --> SharedContent
  NestedDetail --> PubDetailHook["usePublicationDetail<br/>withShop: false"]
  NestedDetail --> BackHref["resolveBackHref"]

  Search --> MatchShop["readSellerAccountId<br/>/shop/:id/publication/:pubId"]
  Search --> ReadSearch
  Search --> BuildParams
  Search --> Normalize["normalizeCatalogSearchTerm"]

  ShopHook --> GetShop["getPublicShop"]
  PubHook --> GetPublications["getPublications"]
  PubDetailHook --> GetPublication["getPublication"]
  GetShop --> BaseUrl["getApiBaseUrl<br/>VITE_API_BASE_URL"]
  GetPublications --> BaseUrl
  GetPublication --> BaseUrl
  GetShop --> AccountApi["account-api"]
  GetPublications --> CatalogApi["catalog-api"]
  GetPublication --> CatalogApi

  ThemeVars --> ShopTheme["shared/lib/shop-theme<br/>contraste WCAG"]
```

## Modelo de datos y contrato

```mermaid
classDiagram
  class PublicShop {
    +string name
    +string|null description
    +string headerBackground
    +string headerBorder
    +string primary
    +string accent
    +string componentBorder
    +string|null logo
  }

  class PublicationDetail {
    +string id
    +string name
    +number price
    +string currency
    +number|null stock
    +string|null description
    +string sellerAccountId
    +List~ProductImage~ images
  }

  class ProductImage {
    +string id
    +string url
  }

  class PublicationsResponse {
    +List~Publication~ items
    +number page
    +number size
    +number totalItems
    +number totalPages
  }

  class ShopChrome {
    +PublicShop|null shop
    +boolean themeEnabled
  }

  class ShopState {
    <<union>>
    +string status
    +PublicShop shop
    +Error error
  }

  class ShopOutletContext {
    +ShopState state
    +retry() void
    +setThemeEnabled(enabled) void
  }

  class LayoutOutletContext {
    +setShopChrome(chrome) void
  }

  class CatalogLocation {
    +string|null sellerAccountId
    +string name
    +number page
    +number size
  }

  class ShopTheme {
    +parseHexColor(value) Rgb
    +relativeLuminance(color) number
    +contrastRatio(a, b) number
    +deriveReadableTextColor(background) string
    +selectBrandColor(primary, headerBackground) string
    +buildShopThemeVariables(shop) Map
  }

  class UseShop {
    +useShop(sellerAccountId) ShopState
    +retry() void
  }

  class UsePublicationDetail {
    +usePublicationDetail(id, options) PublicationDetailState
    +retry() void
  }

  class GetPublicShop {
    +getPublicShop(input) PublicShop|null
  }

  class GetPublication {
    +getPublication(input) PublicationDetail|null
  }

  class CatalogApi {
    +getPublications(input) PublicationsResponse
  }

  ShopChrome *-- PublicShop
  ShopOutletContext *-- ShopState
  ShopState ..> PublicShop
  LayoutOutletContext ..> ShopChrome
  UseShop ..> GetPublicShop
  UseShop ..> ShopState
  UsePublicationDetail ..> GetPublication
  GetPublicShop ..> PublicShop
  GetPublication ..> PublicationDetail
  PublicationDetail *-- ProductImage
  PublicationsResponse *-- Publication
  ShopTheme ..> PublicShop
  CatalogLocation ..> PublicShop : sellerAccountId
```

- `ShopState.status` toma `loading`, `success`, `not-found` o `error`.
- `ShopChrome.themeEnabled` es `true` por defecto; el detalle anidado lo pone en `false`
  cuando la publicación no pertenece a la tienda de la URL.
- `CatalogLocation.sellerAccountId` es `null` en rutas globales y el identificador de la
  tienda en rutas `/shop/...`.
- `PublicShop` es el contrato público de `account-api`; el storefront no persiste ni
  transforma esos datos.

### Contrato HTTP

| Operación | Método | Path | Respuesta exitosa | No encontrado | Credenciales |
| --- | --- | --- | --- | --- | --- |
| Leer tienda pública | GET | `/accounts/shops/{sellerAccountId}` | `200 PublicShop` | `404`/`400` → `null` | `omit` |
| Leer publicaciones (catálogo global) | GET | `/catalog/publication?name&page&size` | `200 PublicationsResponse` | — | `omit` |
| Leer publicaciones de una tienda | GET | `/catalog/publication?sellerAccountId&name&page&size` | `200 PublicationsResponse` | — | `omit` |
| Leer publicación (detalle) | GET | `/catalog/publication/{id}` | `200 PublicationDetail` | `404` → `null` | `omit` |

El host se resuelve con `getApiBaseUrl()` a partir de `VITE_API_BASE_URL`. Las lecturas
envían `Accept: application/json` y no envían cookies ni cabeceras de sesión. El filtrado
por `sellerAccountId` y la validación del vendedor son responsabilidad de `catalog-api` y
`account-api`; este repositorio solo transporta parámetros públicos.

Formas JSON citadas por el plan:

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

```json
{
  "id": "2f5b0f45-6a3e-4d2c-9a11-0b7e8f9c1d23",
  "name": "Zapatillas urbanas",
  "price": 45999.5,
  "currency": "ARS",
  "stock": 3,
  "description": "Suela de goma y malla respirable.",
  "sellerAccountId": "seller-1",
  "images": [{ "id": "9a8b…", "url": "https://cdn.friendly-e-shop.test/zapatillas-1.webp" }]
}
```

## Flujo principal: catálogo de tienda → detalle anidado → pertenencia → tema

```mermaid
sequenceDiagram
  actor V as Visitante
  participant R as Router
  participant L as Layout
  participant SS as ShopScope
  participant US as useShop
  participant GS as getPublicShop
  participant AA as account-api
  participant SH as SellerShop
  participant CR as CatalogResults
  participant SPD as ShopPublicationDetail
  participant UPD as usePublicationDetail
  participant GP as getPublication
  participant CA as catalog-api
  participant PC as PublicationDetailContent

  V->>R: abre /shop/:sellerAccountId
  R-->>SS: monta ShopScope
  SS->>US: useShop(sellerAccountId)
  US->>GS: getPublicShop({ sellerAccountId, signal })
  GS->>AA: GET /accounts/shops/{sellerAccountId}<br/>Accept JSON, credentials omit

  alt 200 con tema, logo y descripción
    AA-->>GS: PublicShop
    GS-->>US: PublicShop
    US-->>SS: state success
    SS->>L: setShopChrome({ shop, themeEnabled: true })
    L-->>V: header con tema, logo y marca de tienda<br/>document.title y favicon sin cambios
    SS->>SH: Outlet context { state, retry, setThemeEnabled }
    SH->>CR: CatalogResults con sellerAccountId
    CR-->>V: grilla + toolbar
    SH-->>V: ShopDescription al pie si hay descripción

    V->>CR: activa una tarjeta
    CR->>R: Link /shop/:sellerAccountId/publication/:id<br/>state.from { sellerAccountId, name, page, size }
    R-->>SPD: monta detalle anidado

    SPD->>UPD: usePublicationDetail(id, { withShop: false })
    UPD->>GP: getPublication({ id, signal })
    GP->>CA: GET /catalog/publication/{id}
    CA-->>GP: PublicationDetail

    alt publication.sellerAccountId === sellerAccountId
      GP-->>UPD: PublicationDetail
      UPD-->>SPD: state success
      SPD->>SPD: mantiene themeEnabled true
      SPD->>PC: renderiza contenido compartido
      PC-->>V: detalle con tema y marca de tienda
    else publicación de otro vendedor
      GP-->>UPD: PublicationDetail
      UPD-->>SPD: state success
      SPD->>SS: setThemeEnabled(false)
      SS->>L: setShopChrome({ shop, themeEnabled: false })
      L-->>V: colores actuales; marca y logo de la URL
      SPD-->>V: PublicationDetailStatus not-found + «Volver al catálogo»
    end

    V->>SPD: activa «Volver al catálogo»
    SPD->>R: resolveBackHref(from, sellerAccountId)
    alt hay historial
      R-->>CR: /shop/:sellerAccountId?name&page&size
    else sin historial
      R-->>CR: /shop/:sellerAccountId (página 1, tamaño por defecto, sin término)
    end

  else 404 o 400
    AA-->>GS: 404/400
    GS-->>US: null
    US-->>SS: state not-found
    SS->>L: setShopChrome({ shop: null, themeEnabled: true })
    SS->>R: Navigate a "/" replace desde SellerShop
    R-->>V: catálogo global
  else red, 5xx o JSON inválido
    AA-->>GS: error
    GS-->>US: Error
    US-->>SS: state error
    SS->>L: setShopChrome({ shop: null, themeEnabled: true })
    L-->>V: tokens actuales + /favicon.svg
    SH-->>V: ShopStatus de error con «Reintentar»
    SPD-->>V: página operativa sin bloque de tienda
  end

  opt logo con URL que falla al cargar
    L->>L: onError del logo
    L-->>V: vuelve a /favicon.svg sin interrumpir la página
  end

  opt visitante reintenta la tienda
    V->>SH: clic Reintentar en ShopStatus
    SH->>SS: retry()
    SS->>US: nueva lectura de tienda y tema
  end
```

Observaciones del flujo:

1. `ShopScope` hace una única lectura de tienda por ámbito; catálogo y detalle anidado
   consumen `ShopOutletContext` y no repiten `getPublicShop`.
2. El tema se aplica desde el `Layout` con variables CSS en un ancestro; no hay recarga
   completa entre catálogo y detalle.
3. La pertenencia se valida comparando `publication.sellerAccountId` con el
   `sellerAccountId` de la URL, sin consultas adicionales.
4. Un fallo de tema o logo degrada al aspecto actual y no bloquea la página; un fallo de los
   datos de tienda que impide el catálogo mantiene `ShopStatus` de error con reintento.
5. `document.title` y el favicon no se modifican en ningún flujo.

## Flujo de búsqueda desde el detalle anidado

```mermaid
sequenceDiagram
  actor V as Visitante
  participant PS as ProductSearch
  participant R as Router
  participant SS as ShopScope
  participant SH as SellerShop
  participant CR as CatalogResults
  participant ST as Storefront
  participant GP as getPublications
  participant CA as catalog-api

  Note over V,PS: Visitante en /shop/:sellerAccountId/publication/:id
  PS->>PS: readSellerAccountId(pathname)
  PS-->>V: casilla «Solo tienda» marcada por defecto

  alt casilla marcada
    V->>PS: escribe término y envía (Enter o lupa)
    PS->>PS: normalizeCatalogSearchTerm (máx. 100, trim)
    PS->>PS: buildCatalogSearchParams({ name, page: 1, size })
    PS->>R: navigate /shop/:sellerAccountId?name&page&size
    R-->>SS: misma tienda, nuevos search params
    SS->>SH: monta catálogo de la tienda
    SH->>CR: CatalogResults con sellerAccountId
    CR->>GP: getPublications({ sellerAccountId, name, page, size })
    GP->>CA: GET /catalog/publication?sellerAccountId&name&page&size
    CA-->>GP: publicaciones de esa tienda
    GP-->>CR: PublicationsResponse
    CR-->>V: grilla filtrada dentro de la tienda
  else casilla desmarcada
    V->>PS: desmarca y envía (Enter o lupa)
    PS->>PS: normalizeCatalogSearchTerm + buildCatalogSearchParams
    PS->>R: navigate /?name&page&size
    R-->>ST: monta Storefront
    ST->>CR: CatalogResults sin sellerAccountId
    CR->>GP: getPublications({ name, page, size })
    GP->>CA: GET /catalog/publication?name&page&size
    CA-->>GP: publicaciones de todo el catálogo
    GP-->>CR: PublicationsResponse
    CR-->>V: grilla global filtrada
  end

  alt término vacío o solo espacios
    PS->>PS: no agrega name
    PS->>R: navega con page=1 y size activo
    CR-->>V: grilla del alcance sin filtro por nombre
  end

  alt detalle global sin sellerAccountId
    PS-->>V: sin casilla «Solo tienda»
  end
```

## Estados del ámbito de tienda

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> success: 200 tienda con tema y logo
  loading --> notFound: 404, 400 o id ausente
  loading --> error: red, 5xx o JSON/forma inválida
  error --> loading: Reintentar
  success --> loading: cambia sellerAccountId
  error --> loading: cambia sellerAccountId
  success --> success: themeEnabled true/false
  notFound --> [*]: SellerShop Navigate a "/" replace
```

- `loading` publica `shop: null`: el `Layout` usa tokens base y `/favicon.svg`; el catálogo
  muestra «Cargando tienda…» y el detalle conserva su carga.
- `notFound` redirige a `/` desde `SellerShop`; el detalle anidado sigue operativo sin
  bloque de tienda.
- `error` publica `shop: null`: aspecto actual y página operativa; el catálogo muestra
  `ShopStatus` de error con reintento.
- `success` publica la tienda y su tema; `themeEnabled` puede pasar a `false` cuando el
  detalle detecta una publicación de otro vendedor.

## Estados del detalle anidado

```mermaid
stateDiagram-v2
  [*] --> publicationLoading
  publicationLoading --> publicationNotFound: 404 o id ausente
  publicationLoading --> publicationError: red, 5xx o JSON inválido
  publicationLoading --> membershipCheck: 200 publicación
  membershipCheck --> detail: sellerAccountId coincide
  membershipCheck --> mismatch: sellerAccountId distinto
  detail --> [*]: «Volver al catálogo»
  mismatch --> [*]: «Volver al catálogo» sin tema de tienda
  publicationError --> publicationLoading: Reintentar publicación
  publicationNotFound --> [*]: «Volver al catálogo»
  publicationError --> [*]: «Volver al catálogo»
```

- En todos los estados, «Volver al catálogo» está visible y usa
  `resolveBackHref(from, sellerAccountId)`.
- `mismatch` no renderiza `PublicationDetailContent` ni el bloque de tienda y suprime el
  tema mediante `setThemeEnabled(false)`.
- Al desmontar o volver a una publicación válida, `setThemeEnabled(true)` restaura el tema
  del ámbito para la siguiente navegación.

## Reglas de navegación y retorno

| Entrada | Ruta resultante | Tema | Notas |
| --- | --- | --- | --- |
| Tarjeta del catálogo de tienda | `/shop/:sellerAccountId/publication/:id` | Sí, si pertenece | `state.from` con tienda, término, página y tamaño. |
| Tarjeta del catálogo global | `/publication/:id` | No | `state.from` con `sellerAccountId: null`. |
| «Volver al catálogo» con historial de tienda | `/shop/:sellerAccountId?name&page&size` | Sí | Conserva término, página y tamaño. |
| «Volver al catálogo» sin historial | `/shop/:sellerAccountId` | Sí | Página 1, tamaño por defecto, sin término. |
| «Volver al catálogo» del detalle global | `/` o `/?...` | No | Alcance global. |
| Búsqueda marcada desde el detalle anidado | `/shop/:sellerAccountId?name&page=1&size` | Sí | Conserva tienda y tamaño activo. |
| Búsqueda desmarcada desde el detalle anidado | `/?name&page=1&size` | No | Catálogo global. |
| Publicación de otro vendedor en URL anidada | misma URL | No | Estado no encontrado; tema suprimido; marca/logo de la URL. |
| Fallo de tema o logo | misma URL | No | Tokens base y `/favicon.svg`; página operativa. |
| Tienda inexistente en catálogo | `/` | No | `Navigate` con `replace` desde `SellerShop`. |
| Fallo de datos de tienda en catálogo | misma URL | No | `ShopStatus` de error con reintento. |

- `buildCatalogSearchParams` centraliza el orden `name`, `page`, `size`, omite `name`
  vacío y omite `size` cuando es el valor por defecto.
- `readCatalogSearch` valida y normaliza la URL antes de usarla.
- `resolveBackHref` es el único punto de decisión del destino de «Volver al catálogo».
- No se modifica `document.title` ni el favicon en ninguna navegación.

## Trazabilidad resumida de RF en los diagramas

| RF | Elemento del diagrama |
| --- | --- |
| RF-1, RF-2 | `ShopScope` → `setShopChrome` → `Layout` → `buildShopThemeVariables`. |
| RF-3, RF-4 | `ShopChrome.shop = null` fuera de tienda y cleanup de `ShopScope`. |
| RF-5, RF-6, RF-7, RF-8, RF-9 | Variables `--color-header-*`, `--color-primary`, `--color-accent` y `--color-border` en `Layout`. |
| RF-10 | `useShop` → `getPublicShop` → `account-api` con `PublicShop` ampliado. |
| RF-11, RF-29, RF-30 | `ShopScope` y `ShopPublicationDetail` leen la URL; tema y marca sin historial. |
| RF-12 | `Storefront` y `PublicationDetail` global no publican `ShopChrome`. |
| RF-13, RF-14, RF-15, RF-16, RF-17 | Logo en `Layout` con `logo`, fallback `/favicon.svg` y `onError`. |
| RF-18, RF-19, RF-20, RF-21, RF-22, RF-23, RF-24 | `ShopDescription` solo en `SellerShop`; ausente en detalle y rutas globales. |
| RF-25, RF-26 | Rutas hermanas `shop/:sellerAccountId/publication/:id` y `publication/:id`. |
| RF-27, RF-28 | `ProductCard` → `Link` anidado o global según `from.sellerAccountId`. |
| RF-31 | `PublicationDetailContent` compartido entre detalle global y anidado. |
| RF-32 | `PublicationDetailStatus` not-found en `ShopPublicationDetail`. |
| RF-33, RF-34, RF-35, RF-36, RF-37, RF-38, RF-39, RF-40, RF-41 | `ProductSearch` con `readSellerAccountId`, casilla y navegación por alcance. |
| RF-42, RF-43, RF-44, RF-45, RF-46, RF-63 | `resolveBackHref`, `buildCatalogHref` y visibilidad permanente del enlace. |
| RF-47, RF-48, RF-49, RF-50, RF-51 | `ShopTheme` y variables derivadas aplicadas por `Layout`. |
| RF-52, RF-53, RF-54, RF-55 | Estados de `ShopScope`, `ShopStatus`, `retry` y detalle operativo. |
| RF-56, RF-57 | `ProductSearch` conserva `size`, fija página 1 y aplica el término. |
| RF-58, RF-59, RF-60 | Comparación de pertenencia en `ShopPublicationDetail` y `setThemeEnabled(false)`. |
| RF-61, RF-62 | `shop: null` o `themeEnabled: false` → tokens base y SVG por defecto; página operativa. |
