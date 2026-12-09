# UML 004 — Página pública de la tienda del vendedor

Diagramas del desarrollo planificado para `client-web`. Reflejan los archivos, rutas, contratos y flujos de `spec.md`, `plan.md` y `tasks.md`. Los identificadores de Mermaid conservan los nombres reales previstos en el código. No se inventan capas ni servicios fuera de este repositorio.

## Estructura de módulos

```text
src/app/
├── shared/
│   ├── api/
│   │   ├── catalog/
│   │   │   ├── constants.ts                 # CATALOG_PATHS.publication + CATALOG_QUERY_PARAMS.sellerAccountId
│   │   │   ├── types.ts                     # Publication + PublicationsResponse
│   │   │   └── get-publications/
│   │   │       ├── get-publications.ts      # sellerAccountId opcional
│   │   │       └── get-publications.test.ts
│   │   └── account/
│   │       ├── constants.ts                 # ACCOUNT_PATHS.publicShop
│   │       ├── types.ts                     # PublicShop
│   │       └── get-public-shop/
│   │           ├── get-public-shop.ts       # 404/400 → null
│   │           └── get-public-shop.test.ts
│   ├── components/
│   │   ├── AccountSession/                  # existente
│   │   ├── ProductImageCarousel/            # existente
│   │   └── CatalogResults/
│   │       ├── CatalogResults.tsx
│   │       ├── CatalogResults.test.tsx
│   │       ├── constants.ts
│   │       ├── hooks/use-publications/
│   │       ├── ProductCard/
│   │       ├── ProductGrid/
│   │       ├── ProductGridPagination/
│   │       ├── ProductPageSize/
│   │       ├── CatalogToolbar/
│   │       └── ProductGridStatus/
│   ├── config/
│   │   ├── api-base-url.ts                  # VITE_API_BASE_URL
│   │   ├── catalog-search.ts                # CATALOG_PAGE_SIZE_OPTIONS, normalización
│   │   └── shop-chrome.ts                   # LayoutOutletContext
│   └── lib/
│       ├── format-price/                    # existente
│       └── catalog-location/
│           ├── catalog-location.ts          # buildCatalogSearchParams, buildCatalogHref
│           ├── catalog-location.test.ts
│           ├── read-catalog-search.ts
│           └── read-catalog-search.test.ts
└── views/
    ├── Layout/
    │   ├── Layout.tsx                       # marca desde Outlet context
    │   ├── Layout.test.tsx
    │   └── ProductSearch/
    │       ├── ProductSearch.tsx            # matchPath + casilla de tienda
    │       └── ProductSearch.test.tsx
    ├── Storefront/
    │   ├── Storefront.tsx                   # CatalogResults sin sellerAccountId
    │   ├── Storefront.test.tsx
    │   └── constants.ts
    ├── SellerShop/
    │   ├── SellerShop.tsx
    │   ├── SellerShop.test.tsx
    │   ├── constants.ts
    │   ├── hooks/use-shop/
    │   │   ├── use-shop.ts
    │   │   └── use-shop.test.tsx
    │   └── components/ShopStatus/
    │       ├── ShopStatus.tsx
    │       └── ShopStatus.test.tsx
    └── PublicationDetail/
        ├── PublicationDetail.tsx            # pasa sellerAccountId
        ├── PublicationDetail.test.tsx
        └── components/PublicationShop/
            ├── PublicationShop.tsx          # Link a /shop/:sellerAccountId
            └── PublicationShop.test.tsx
```

## Rutas

| Ruta | Vista | Layout | Params de URL |
| --- | --- | --- | --- |
| `/` | `Storefront` | `Layout` | `name`, `page`, `size` |
| `/publication/:id` | `PublicationDetail` | `Layout` | `id` |
| `/shop/:sellerAccountId` | `SellerShop` | `Layout` | `sellerAccountId`, `name`, `page`, `size` |

`routes.tsx` registra `shop/:sellerAccountId` como hija de `Layout`. El header, la marca y `AccountSession` permanecen montados; solo cambia el contenido de `<Outlet />`.

## Composición de componentes, hooks y clientes

```mermaid
flowchart TB
  Main["main.tsx<br/>createRoot + StrictMode"] --> App["App<br/>RouterProvider"]
  App --> Routes["routes.tsx<br/>createBrowserRouter"]
  Routes --> Layout["Layout<br/>header sticky + Outlet"]
  Layout --> Brand["Marca visible<br/>shopName ?? 'Friendly E-Shop'"]
  Layout --> Search["ProductSearch"]
  Layout --> Account["AccountSession"]
  Layout --> Storefront["Storefront<br/>ruta /"]
  Layout --> Detail["PublicationDetail<br/>ruta /publication/:id"]
  Layout --> Shop["SellerShop<br/>ruta /shop/:sellerAccountId"]

  Layout -.->|Outlet context| Chrome["LayoutOutletContext<br/>setShopName"]
  Shop --> Chrome

  Detail --> PubShop["PublicationShop<br/>Link a /shop/:sellerAccountId"]
  PubShop --> Shop

  Storefront --> CatalogResults["CatalogResults<br/>sellerAccountId opcional"]
  Shop --> CatalogResults
  Shop --> ShopHook["useShop"]
  Shop --> ShopStatus["ShopStatus<br/>loading · error"]
  ShopStatus --> ShopHook
  CatalogResults --> PubHook["usePublications"]
  CatalogResults --> ReadSearch["readCatalogSearch"]
  CatalogResults --> BuildParams["buildCatalogSearchParams"]
  CatalogResults --> Toolbar["CatalogToolbar"]
  CatalogResults --> GridStatus["ProductGridStatus"]
  CatalogResults --> Grid["ProductGrid"]
  Grid --> Card["ProductCard"]
  Card --> Carousel["shared/components<br/>ProductImageCarousel"]
  Card --> FormatPrice["shared/lib/format-price"]
  Toolbar --> PageSize["ProductPageSize"]
  Toolbar --> Pagination["ProductGridPagination"]

  Search --> MatchPath["matchPath('/shop/:sellerAccountId')"]
  Search --> ReadSearch
  Search --> BuildParams
  Search --> Normalize["normalizeCatalogSearchTerm"]

  ShopHook --> GetShop["getPublicShop"]
  PubHook --> GetPublications["getPublications"]
  GetShop --> BaseUrl["getApiBaseUrl<br/>VITE_API_BASE_URL"]
  GetPublications --> BaseUrl
  GetShop --> AccountApi["account-api"]
  GetPublications --> CatalogApi["catalog-api"]
```

## Modelo de datos y contrato

```mermaid
classDiagram
  class PublicShop {
    +string name
    +string|null description
  }

  class Publication {
    +string id
    +string name
    +number price
    +string currency
    +number|null stock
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

  class GetPublicationsInput {
    +string sellerAccountId
    +string name
    +number page
    +number size
    +AbortSignal signal
  }

  class GetPublicShopInput {
    +string sellerAccountId
    +AbortSignal signal
  }

  class GetPublications {
    +getPublications(input) PublicationsResponse
  }

  class GetPublicShop {
    +getPublicShop(input) PublicShop
  }

  class CatalogSearch {
    +string name
    +number page
    +number size
    +boolean shouldCanonicalizeSearch
  }

  class ShopState {
    <<union>>
    +string status
    +PublicShop shop
    +Error error
  }

  class PublicationsState {
    <<union>>
    +string status
    +PublicationsResponse data
    +Error error
  }

  class UseShop {
    +useShop(sellerAccountId) ShopState
    +retry() void
  }

  class UsePublications {
    +usePublications(input) PublicationsState
    +retry() void
  }

  class EmptyCopy {
    +string title
    +string hint
  }

  class CatalogResultsProps {
    +string sellerAccountId
    +EmptyCopy emptyCatalog
  }

  class LayoutOutletContext {
    +setShopName(name) void
  }

  PublicationsResponse *-- Publication
  Publication *-- ProductImage
  GetPublications ..> GetPublicationsInput
  GetPublications ..> PublicationsResponse
  GetPublicShop ..> GetPublicShopInput
  GetPublicShop ..> PublicShop
  UseShop ..> ShopState
  UseShop ..> GetPublicShop
  UsePublications ..> PublicationsState
  UsePublications ..> GetPublications
  CatalogResultsProps ..> EmptyCopy
```

- `PublicShop.description` es `string | null`; se conserva en `ShopState.shop` y no se renderiza.
- `PublicationsResponse` es la misma forma que ya consume el storefront; la tienda solo agrega `sellerAccountId` a la consulta.
- `ShopState.status` toma `loading`, `success`, `not-found` o `error`.
- `PublicationsState.status` toma `loading`, `success` o `error`.
- `CatalogSearch` es la salida de `readCatalogSearch` y alimenta la URL de la tienda y del catálogo.

### Contrato HTTP

| Operación | Método | Path | Respuesta exitosa | No encontrado | Credenciales |
| --- | --- | --- | --- | --- | --- |
| Leer publicaciones (catálogo) | GET | `/catalog/publication?name&page&size` | `200 PublicationsResponse` | — | `omit` |
| Leer publicaciones de una tienda | GET | `/catalog/publication?sellerAccountId&name&page&size` | `200 PublicationsResponse` | — | `omit` |
| Leer tienda pública | GET | `/accounts/shops/{sellerAccountId}` | `200 PublicShop` | `404`/`400` → `null` | `omit` |

El host se resuelve con `getApiBaseUrl()` a partir de `VITE_API_BASE_URL`. Las lecturas envían `Accept: application/json` y no envían cookies ni cabeceras de sesión. El filtrado por `sellerAccountId` y la validación del vendedor son responsabilidad de `catalog-api` y `account-api`; este repositorio solo transporta parámetros públicos.

Formas JSON citadas por el plan:

```json
{
  "items": [
    {
      "id": "2f5b0f45-6a3e-4d2c-9a11-0b7e8f9c1d23",
      "name": "Zapatillas urbanas",
      "price": 45999.5,
      "currency": "ARS",
      "stock": 3,
      "images": [{ "id": "9a8b…", "url": "https://cdn.friendly-e-shop.test/zapatillas-1.webp" }]
    }
  ],
  "page": 1,
  "size": 24,
  "totalItems": 1,
  "totalPages": 1
}
```

```json
{
  "name": "Bazar del Sur",
  "description": "Artículos para el hogar."
}
```

## Flujo principal: detalle → tienda → APIs → grilla

```mermaid
sequenceDiagram
  actor V as Visitante
  participant PD as PublicationDetail
  participant PS as PublicationShop
  participant R as Router
  participant SS as SellerShop
  participant L as Layout
  participant US as useShop
  participant GS as getPublicShop
  participant CR as CatalogResults
  participant UP as usePublications
  participant GP as getPublications
  participant AA as account-api
  participant CA as catalog-api

  V->>PD: abre /publication/:id
  PD->>PS: renderiza con shop y sellerAccountId
  V->>PS: activa el bloque de tienda
  PS->>R: Link a /shop/:sellerAccountId
  R-->>SS: monta SellerShop con sellerAccountId

  SS->>US: useShop(sellerAccountId)
  US->>GS: getPublicShop({ sellerAccountId, signal })
  GS->>AA: GET /accounts/shops/{sellerAccountId}<br/>Accept JSON, credentials omit

  alt 200 con forma válida
    AA-->>GS: PublicShop { name, description }
    GS-->>US: PublicShop
    US-->>SS: state success
    SS->>L: setShopName(shop.name)
    L-->>V: marca visible = nombre de la tienda<br/>document.title sin cambios
    SS->>CR: CatalogResults con sellerAccountId

    CR->>UP: usePublications({ sellerAccountId, name, page, size })
    UP->>GP: getPublications({ sellerAccountId, name, page, size, signal })
    GP->>CA: GET /catalog/publication<br/>sellerAccountId + name + page + size

    alt 200 con publicaciones
      CA-->>GP: PublicationsResponse
      GP-->>UP: PublicationsResponse
      UP-->>CR: state success
      CR-->>V: toolbar + grilla + paginación
    else 200 sin publicaciones y sin búsqueda
      CA-->>GP: items [] totalItems 0
      GP-->>UP: PublicationsResponse
      UP-->>CR: state success vacío
      CR-->>V: «Esta tienda todavía no tiene productos disponibles.»
    else 200 sin publicaciones con búsqueda
      CA-->>GP: items [] totalItems 0
      GP-->>UP: PublicationsResponse
      UP-->>CR: state success vacío
      CR-->>V: «No encontramos productos para “<término>”.»
    else red, 5xx o JSON inválido
      CA-->>GP: error
      GP-->>UP: Error
      UP-->>CR: state error
      CR-->>V: ProductGridStatus con «Reintentar»
    end
  else 404 o 400
    AA-->>GS: 404/400
    GS-->>US: null
    US-->>SS: state not-found
    SS->>R: Navigate to "/" replace
    R-->>V: catálogo global
  else red, 5xx o JSON inválido
    AA-->>GS: error
    GS-->>US: Error
    US-->>SS: state error
    SS-->>V: ShopStatus de error con «Reintentar»<br/>la URL /shop/:sellerAccountId se mantiene
  end

  alt visitante reintenta la tienda
    V->>SS: clic Reintentar en ShopStatus
    SS->>US: retry()
    US->>GS: nueva lectura de tienda
  end

  alt visitante reintenta las publicaciones
    V->>CR: clic Reintentar en ProductGridStatus
    CR->>UP: retry()
    UP->>GP: nueva lectura de publicaciones
  end
```

Observaciones del flujo:

1. `SellerShop` monta `CatalogResults` solo cuando `useShop` llega a `success`; así no se consultan publicaciones de una tienda inexistente.
2. La marca del header se eleva con `LayoutOutletContext`; `Layout` no vuelve a consultar la tienda ni modifica `document.title`.
3. Un `404`/`400` de tienda es «no encontrada» y redirige; un error de red, `5xx` o JSON inválido es «fallo de lectura» y mantiene la página con reintento.
4. La descripción de la tienda viaja en `PublicShop` pero no se renderiza.
5. El header y `ProductSearch` permanecen montados durante la carga de la tienda y de las publicaciones.

## Flujo de búsqueda y alcance

```mermaid
sequenceDiagram
  actor V as Visitante
  participant PS as ProductSearch
  participant R as Router
  participant SS as SellerShop
  participant CR as CatalogResults
  participant ST as Storefront
  participant GP as getPublications
  participant CA as catalog-api

  Note over V,PS: Visitante en /shop/:sellerAccountId
  PS-->>V: casilla «Buscar dentro de esta tienda» marcada por defecto

  alt casilla marcada
    V->>PS: escribe término y envía (Enter o lupa)
    PS->>PS: normalizeCatalogSearchTerm (máx. 100, trim)
    PS->>PS: buildCatalogSearchParams({ name, page: 1, size })
    PS->>R: navigate /shop/:sellerAccountId?name&page&size
    R-->>SS: misma vista, nuevos search params
    SS->>CR: CatalogResults con sellerAccountId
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

  alt page inválida en la URL de tienda
    CR->>CR: readCatalogSearch marca shouldCanonicalizeSearch
    CR->>R: setSearchParams({ name, page: 1, size }, replace)
    CR-->>V: grilla desde la página 1
  end
```

- La casilla no existe fuera de `/shop/:sellerAccountId`; en `/` y `/publication/:id` el buscador mantiene el comportamiento actual.
- La casilla se inicializa marcada y se vuelve a marcar al cambiar de tienda.
- En la tienda, cambiar de página conserva `name` y `size`; cambiar de tamaño fija `page: 1` y conserva `name`.
- El término se limita a 100 caracteres antes de aplicarse; no se restringen caracteres.

## Estados de la página de tienda

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> success: 200 tienda
  loading --> notFound: 404, 400 o id ausente
  loading --> error: red, 5xx o JSON inválido
  error --> loading: Reintentar
  success --> success: publicaciones loading / error / vacío / grilla
  success --> loading: cambia sellerAccountId
  error --> loading: cambia sellerAccountId
  notFound --> [*]: Navigate a "/"
```

- `loading` muestra `ShopStatus` «Cargando tienda…» y mantiene header y buscador.
- `notFound` redirige a `/` con `replace`; no hay estado visual de tienda inexistente.
- `error` muestra `ShopStatus` de error con «Reintentar»; la URL de tienda no cambia.
- `success` publica el nombre en `Layout` y monta `CatalogResults`, que a su vez gestiona `loading`, `error`, `empty` y `grid` de publicaciones.
- Al desmontar la tienda se limpia `shopName` en `Layout`.

## Estados de la grilla de la tienda

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> grid: totalItems > 0
  loading --> emptyShop: totalItems = 0 y name vacío
  loading --> emptySearch: totalItems = 0 y name no vacío
  loading --> error: red, 5xx o JSON inválido
  error --> loading: Reintentar
  grid --> loading: cambia page, size o name
  emptyShop --> loading: cambia búsqueda o página
  emptySearch --> loading: cambia búsqueda o página
```

- `emptyShop` usa la copia propia de la tienda: «Esta tienda todavía no tiene productos disponibles.».
- `emptySearch` usa «No encontramos productos para “<término>”.».
- `grid` renderiza `CatalogToolbar` y `ProductGrid` con las tarjetas compartidas.
- `ProductGridStatus` anuncia carga con `role="status"` y error con `role="alert"`.

## Reglas de navegación y alcance

| Entrada | Ruta resultante | `sellerAccountId` en la consulta | Notas |
| --- | --- | --- | --- |
| Bloque de tienda en `/publication/:id` | `/shop/:sellerAccountId` | Sí | Enlace accesible «Ver tienda <nombre>». |
| Búsqueda en tienda con casilla marcada | `/shop/:sellerAccountId?name&page&size` | Sí | Permanece en la tienda. |
| Búsqueda en tienda con casilla desmarcada | `/?name&page&size` | No | Catálogo global. |
| Búsqueda en `/` | `/?name&page&size` | No | Sin casilla; comportamiento actual. |
| Cambio de página en tienda | `/shop/:sellerAccountId?name&page&size` | Sí | Conserva `name` y `size`. |
| Cambio de tamaño en tienda | `/shop/:sellerAccountId?name&page=1&size` | Sí | Fija página 1 y conserva `name`. |
| `page` inválida en tienda | `/shop/:sellerAccountId?name&page=1&size` | Sí | `replace` para no ensuciar el historial. |
| Vendedor inexistente, `400` o sin tienda | `/` | No | `Navigate` con `replace`. |
| Error de red o `5xx` de tienda | `/shop/:sellerAccountId` | — | La URL no cambia; se muestra reintento. |

- `buildCatalogSearchParams` centraliza el orden `name`, `page`, `size`, omite `name` vacío y omite `size` cuando es el valor por defecto.
- `readCatalogSearch` valida y normaliza la URL antes de usarla.
- No se modifica `document.title` en ninguna navegación.
- La casilla de tienda no se renderiza en `/` ni en `/publication/:id`.

## Trazabilidad resumida de RF en los diagramas

| RF | Elemento del diagrama |
| --- | --- |
| RF-1, RF-2, RF-3 | `PublicationShop` → `Link` → ruta `shop/:sellerAccountId` → `SellerShop`. |
| RF-4, RF-5, RF-6, RF-7 | `useShop` → `getPublicShop`; `LayoutOutletContext`; marca sin tocar `document.title`; `description` no renderizada. |
| RF-8, RF-9, RF-10 | `SellerShop` bajo `Layout`; `CatalogResults` con `ProductCard`, `ProductGrid`, `CatalogToolbar`, `ProductPageSize` y `ProductGridPagination`. |
| RF-11, RF-12, RF-13 | `ProductSearch` con `matchPath('/shop/:sellerAccountId')` y casilla local marcada por defecto. |
| RF-14, RF-15, RF-16, RF-17, RF-18 | `ProductSearch` → `buildCatalogSearchParams`; ruta de tienda o `/`; submit por Enter/lupa; `name` omitido si vacío. |
| RF-19, RF-20 | `CatalogResults` → `handleSelectPage` / `handleSelectSize`. |
| RF-21, RF-22 | `ShopStatus` y `ProductGridStatus` en `loading`. |
| RF-23, RF-24 | `ProductGridStatus` vacío con `searchTerm` o con `emptyCatalog` de tienda. |
| RF-25, RF-26 | `usePublications` error + `retry`. |
| RF-27, RF-28 | `getPublicShop` `404`/`400` → `null` → `Navigate` a `/`. |
| RF-29, RF-30, RF-31 | `Layout` mantiene `ProductSearch` y `AccountSession`; ruta pública con `credentials: 'omit'`. |
| RF-32, RF-33 | `normalizeCatalogSearchTerm`; `readCatalogSearch` + canonicalización a página 1. |
| RF-34 | `CatalogResults` reutiliza `CATALOG_PAGE_SIZE_OPTIONS` del storefront. |
| RF-35, RF-36 | `useShop` error + `ShopStatus` con `retry`; la URL se mantiene. |
| RF-37 | `ProductSearch` desmarcado → `/?name&page&size`. |
