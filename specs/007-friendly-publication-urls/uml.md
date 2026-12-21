# UML 007 — URLs amigables en el storefront

Diagramas del desarrollo planificado para `client-web`. Reflejan los archivos, rutas,
contratos y flujos de `spec.md`, `plan.md` y `tasks.md`. Los identificadores de Mermaid
conservan los nombres reales previstos en el código. No se inventan capas ni servicios
fuera de este repositorio.

## Rutas canónicas

`shopSlug = {slug}-{publicId}` y `productRef = {slug}-{publicId}` o `{publicId}` (sin slug).
Los segmentos se codifican con `encodeURIComponent` al armar los paths.

| Ruta | Vista bajo `Layout` | Resolución | Reglas de URL |
| --- | --- | --- | --- |
| `/` | `Storefront` | `CatalogResults` global con `shopSlug: null` | Catálogo global sin tema, sin filtro de vendedor y sin agrupación. Enlaces a `/publication/{productRef}`. |
| `/publication/:productRef` | `PublicationDetail` | `usePublicationDetail(productRef)` con `withShop: true` | Resuelve la publicación con `GET /catalog/publication/{productRef}` y la tienda con `GET /accounts/shops/by-account/{sellerAccountId}`. Slug anterior redirige con `replace` a `/publication/{slug}-{publicId}`; UUID → no encontrada sin fetch. |
| `/shop/:shopSlug` | `ShopScope` → `SellerShop` | `useShop(shopSlug)` y `GET /accounts/shops/{shopSlug}` | Slug anterior redirige con `replace` a `/shop/{shopSlugVigente}` conservando query, hash y `state`; UUID, `404` o `400` → `Navigate replace` a `/`. |
| `/shop/:shopSlug/publication/:productRef` | `ShopScope` → `ShopPublicationDetail` | Publicación con `GET /catalog/publication/{productRef}` y tienda resuelta por `ShopScope` | Valida pertenencia contra `shop.sellerAccountId`. Slug anterior de tienda o producto redirige con `replace`; publicación de otro vendedor → no encontrada y tema desactivado; UUID → no encontrada sin fetch. |

Las rutas antiguas con UUID caen en `:shopSlug` o `:productRef` y las guardias las tratan
como no encontradas sin rutas adicionales.

## Estructura de módulos

```mermaid
flowchart TB
  subgraph App["src/app · rutas, layout y vistas"]
    Routes["routes.tsx<br/>createBrowserRouter"]
    Layout["views/Layout<br/>header + Outlet"]
    Storefront["views/Storefront/Storefront.tsx"]
    PubDetail["views/PublicationDetail/PublicationDetail.tsx"]
    ShopScope["views/ShopScope/ShopScope.tsx"]
    SellerShop["views/SellerShop/SellerShop.tsx"]
    ShopPubDetail["views/ShopPublicationDetail/ShopPublicationDetail.tsx"]
    ProductSearch["views/Layout/ProductSearch/ProductSearch.tsx"]
  end

  subgraph Hooks["Resolución y contexto"]
    UseShop["views/ShopScope/hooks/use-shop/use-shop.ts<br/>useShop(shopSlug)"]
    UsePub["views/PublicationDetail/hooks/use-publication-detail/use-publication-detail.ts<br/>usePublicationDetail(productRef, { withShop })"]
    UsePubs["usePublications<br/>sin cambios de contrato"]
    ShopChrome["shared/config/shop-chrome.ts<br/>ShopState / ShopOutletContext"]
  end

  subgraph Components["shared/components"]
    CatalogResults["CatalogResults/CatalogResults.tsx<br/>sellerAccountId + shopSlug"]
    Groups["CatalogResults/ProductCategoryGroups/ProductCategoryGroups.tsx"]
    ProductGrid["CatalogResults/ProductGrid/ProductGrid.tsx"]
    ProductCard["CatalogResults/ProductCard/ProductCard.tsx"]
    DetailContent["PublicationDetailContent/PublicationDetailContent.tsx"]
    PubShop["PublicationDetailContent/PublicationShop/PublicationShop.tsx"]
  end

  subgraph Lib["shared/lib"]
    Urls["storefront-urls/storefront-urls.ts<br/>isUuidIdentifier · buildShopSlug · buildProductRef<br/>build*Path · isCanonical* · replaceShopSlugInPath"]
    CatalogLoc["catalog-location/catalog-location.ts<br/>CatalogLocation.shopSlug<br/>readCatalogReturnState · resolveBackHref"]
  end

  subgraph Api["shared/api"]
    AccountVal["account/validators.ts<br/>toPublicShop · isPublicShop"]
    GetBySlug["account/get-public-shop-by-slug/get-public-shop-by-slug.ts<br/>GET /accounts/shops/{shopSlug}"]
    GetByAccount["account/get-public-shop-by-account/get-public-shop-by-account.ts<br/>GET /accounts/shops/by-account/{sellerAccountId}"]
    CatalogVal["catalog/validators.ts<br/>slug + publicId"]
    GetPub["catalog/get-publication/get-publication.ts<br/>GET /catalog/publication/{productRef}"]
    GetPubs["catalog/get-publications/get-publications.ts<br/>GET /catalog/publication?sellerAccountId&name&page&size"]
  end

  Routes --> Layout
  Layout --> Storefront
  Layout --> PubDetail
  Layout --> ShopScope
  Layout --> ProductSearch

  ShopScope --> SellerShop
  ShopScope --> ShopPubDetail
  ShopScope --> UseShop
  ShopScope --> ShopChrome
  ShopChrome --> SellerShop
  ShopChrome --> ShopPubDetail

  UseShop --> GetBySlug
  UseShop --> Urls
  GetBySlug --> AccountVal

  UsePub --> GetPub
  UsePub --> GetByAccount
  UsePub --> Urls
  GetPub --> CatalogVal
  GetByAccount --> AccountVal
  GetPubs --> CatalogVal

  Storefront --> CatalogResults
  SellerShop --> CatalogResults
  CatalogResults --> UsePubs
  UsePubs --> GetPubs
  CatalogResults --> Groups
  CatalogResults --> ProductGrid
  Groups --> ProductGrid
  ProductGrid --> ProductCard
  ProductCard --> Urls
  ProductCard --> CatalogLoc

  PubDetail --> UsePub
  PubDetail --> DetailContent
  PubDetail --> CatalogLoc
  ShopPubDetail --> UsePub
  ShopPubDetail --> DetailContent
  ShopPubDetail --> CatalogLoc
  DetailContent --> PubShop
  PubShop --> Urls

  ProductSearch --> Urls
```

- `storefront-urls` es la única utilidad compartida para formato, canonicalización,
  guardia UUID y armado de paths; `ProductCard`, `ProductSearch`, `ShopScope`,
  `PublicationDetail`, `ShopPublicationDetail` y `PublicationShop` la consumen.
- `UseShop` aplica `isUuidIdentifier(shopSlug)` antes de llamar a `getPublicShopBySlug`;
  `UsePub` aplica `isUuidIdentifier(productRef)` antes de llamar a `getPublication`.
- `UsePub` obtiene la tienda del detalle global con `getPublicShopByAccount`; en el
  detalle anidado `ShopScope` ya resolvió la tienda y la publica por `ShopOutletContext`.
- `CatalogLocation` usa `shopSlug` en lugar de `sellerAccountId`; el `sellerAccountId`
  queda solo como filtro de la consulta de catálogo.
- `get-public-shop` se elimina; los dos clientes nuevos comparten `account/validators.ts`.
- Todos los clientes API resuelven el host con `getApiBaseUrl()` a partir de
  `VITE_API_BASE_URL`. No se agregan dependencias ni capas nuevas.

## Modelo de datos y contrato

```mermaid
classDiagram
  class ShopIdentity {
    +string slug
    +string publicId
  }

  class ProductIdentity {
    +string slug
    +string publicId
  }

  class PublicShop {
    +string sellerAccountId
    +string slug
    +string publicId
    +string name
    +string|null description
    +string headerBackground
    +string headerBorder
    +string primary
    +string accent
    +string componentBorder
    +string|null logo
  }

  class Publication {
    +string id
    +string slug
    +string publicId
    +string name
    +number price
    +string currency
    +number|null stock
    +PublicationCategory|null category
    +List~ProductImage~ images
  }

  class PublicationDetail {
    +string id
    +string slug
    +string publicId
    +string name
    +number price
    +string currency
    +number|null stock
    +string|null description
    +string sellerAccountId
    +PublicationCategory|null category
    +List~ProductImage~ images
  }

  class CatalogLocation {
    +string|null shopSlug
    +string|null name
    +number|null page
    +number|null size
  }

  class StorefrontUrls {
    +isUuidIdentifier(value) boolean
    +buildShopSlug(shop) string
    +buildProductRef(product) string
    +buildShopPath(shopSlug) string
    +buildShopPublicationPath(shopSlug, productRef) string
    +buildPublicationPath(productRef) string
    +isCanonicalShopSlug(received, shop) boolean
    +isCanonicalProductRef(received, product) boolean
    +replaceShopSlugInPath(pathname, shopSlug) string
  }

  class GetPublicShopBySlug {
    +getPublicShopBySlug(input) PublicShop|null
  }

  class GetPublicShopByAccount {
    +getPublicShopByAccount(input) PublicShop|null
  }

  class GetPublication {
    +getPublication(input) PublicationDetail|null
  }

  class GetPublications {
    +getPublications(input) PublicationsResponse
  }

  class CatalogResults {
    +string sellerAccountId
    +string shopSlug
    +EmptyCopy emptyCatalog
  }

  class ProductCard {
    +Publication product
    +CatalogLocation from
    +number size
  }

  class PublicationShop {
    +PublicShop|null shop
  }

  PublicShop ..> ShopIdentity
  Publication ..> ProductIdentity
  PublicationDetail ..> ProductIdentity
  StorefrontUrls ..> ShopIdentity
  StorefrontUrls ..> ProductIdentity
  GetPublicShopBySlug ..> PublicShop
  GetPublicShopByAccount ..> PublicShop
  GetPublication ..> PublicationDetail
  GetPublications ..> Publication
  CatalogResults --> CatalogLocation
  CatalogResults --> ProductCard
  ProductCard --> Publication
  PublicationShop --> PublicShop
  CatalogResults ..> GetPublications
```

`PublicationDetailContent` recibe `publication` y `shop: PublicShop | null` y delega el
bloque de tienda en `PublicationShop`. `ShopPublicationDetail` usa el `shop` resuelto por
`ShopScope`; `PublicationDetail` usa el `shop` obtenido por
`getPublicShopByAccount`.

### Contrato HTTP

| Operación | Método y path | Respuesta exitosa | No encontrado / error |
| --- | --- | --- | --- |
| Resolver tienda por slug público | `GET {VITE_API_BASE_URL}/accounts/shops/{shopSlug}` | `200 PublicShop` con `sellerAccountId`, `slug`, `publicId` y datos visuales | `404` y `400` → `null`; otro `!ok`, red o forma inválida → `Error`; aborto se propaga |
| Resolver tienda por cuenta | `GET {VITE_API_BASE_URL}/accounts/shops/by-account/{sellerAccountId}` | `200 PublicShop` | `404` y `400` → `null`; otro `!ok`, red o forma inválida → `Error`; aborto se propaga |
| Listar publicaciones | `GET {VITE_API_BASE_URL}/catalog/publication?sellerAccountId={id}&name={term}&page={n}&size={n}` | `200 PublicationsResponse` con `items[].slug` y `items[].publicId` | Errores existentes de listado; query, paginación y agrupación sin cambios |
| Resolver publicación | `GET {VITE_API_BASE_URL}/catalog/publication/{productRef}` | `200 PublicationDetail` con `slug` y `publicId` | `404` → `null`; otro `!ok`, red o forma inválida → `Error`; aborto se propaga |

Todas las lecturas envían `Accept: application/json` y `credentials: omit`.

Formas JSON citadas por el plan:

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

Los elementos de `items` del listado conservan la forma de `Publication` y agregan `slug`
y `publicId`. `sellerAccountId`, `slug` y `publicId` son cadenas no vacías obligatorias;
si faltan o tienen otra forma, los clientes lanzan `Shop response shape is invalid`,
`Publication response shape is invalid` o `Catalog response shape is invalid` según
corresponda.

### Guardia UUID y canonicalización

| Caso | Regla |
| --- | --- |
| `isUuidIdentifier` | Evalúa el formato completo `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` sin distinguir mayúsculas; el regex se compila una sola vez. |
| `shopSlug` UUID | `useShop` devuelve `not-found` sin `fetch`; `ShopScope` redirige con `replace` a `/`. |
| `productRef` UUID | `usePublicationDetail` devuelve `not-found` sin `fetch`; la vista muestra «Publicación no encontrada». |
| `productRef = {publicId}` | `isCanonicalProductRef` devuelve `true`; se muestra el detalle sin redirigir. |
| Slug anterior de tienda | `ShopScope` compara con `buildShopSlug(state.shop)` y usa `replaceShopSlugInPath(location.pathname, canonicalShopSlug)` conservando path hijo, `search`, `hash` y `location.state`. |
| Slug anterior de producto | `PublicationDetail` y `ShopPublicationDetail` usan `isCanonicalProductRef` y redirigen con `<Navigate replace>` a `buildPublicationPath` o `buildShopPublicationPath`, conservando `search`, `hash` y `state`. |
| Slug vigente | No se renderiza `<Navigate>`; no hay redirección. |

## Flujo principal: resolución canónica y navegación

```mermaid
sequenceDiagram
  actor V as Visitante
  participant SS as ShopScope
  participant US as useShop
  participant SU as storefront-urls
  participant GS as getPublicShopBySlug
  participant AA as account-api
  participant SH as SellerShop
  participant CR as CatalogResults
  participant PC as ProductCard
  participant VD as PublicationDetail / ShopPublicationDetail
  participant UP as usePublicationDetail
  participant GP as getPublication
  participant CA as catalog-api
  participant GA as getPublicShopByAccount
  participant DC as PublicationDetailContent
  participant PS as PublicationShop

  Note over V,AA: 1) Catálogo de tienda /shop/{shopSlug}
  V->>SS: abre /shop/{shopSlug}?name&page&size
  SS->>US: useShop(shopSlug)
  US->>SU: isUuidIdentifier(shopSlug)
  alt UUID o shopSlug vacío
    US-->>SS: state not-found (sin fetch)
    SS-->>V: Navigate replace a /
  else identificador válido
    US->>GS: getPublicShopBySlug({ shopSlug, signal })
    GS->>AA: GET {VITE_API_BASE_URL}/accounts/shops/{shopSlug}<br/>Accept: application/json · credentials: omit
    alt 200 PublicShop válido
      AA-->>GS: PublicShop (sellerAccountId, slug, publicId, name, description, colores, logo)
      GS->>GS: valida con account/validators.ts
      GS-->>US: PublicShop
      US-->>SS: state success
      SS->>SU: buildShopSlug(shop) / isCanonicalShopSlug(shopSlug, shop)
      alt shopSlug no canónico (slug anterior)
        SS->>SU: replaceShopSlugInPath(location.pathname, canonicalShopSlug)
        SS-->>V: Navigate replace { pathname, search, hash } state=location.state
      else shopSlug canónico
        SS->>SH: Outlet context { state, retry, setThemeEnabled }
        SH->>CR: sellerAccountId=shop.sellerAccountId<br/>shopSlug=buildShopSlug(shop)
        CR->>CA: GET /catalog/publication?sellerAccountId={id}&name={term}&page={n}&size={n}<br/>Accept JSON · credentials omit
        CA-->>CR: PublicationsResponse con items[].slug y items[].publicId
        CR->>PC: product + from { shopSlug, name, page, size }
        PC->>SU: buildProductRef(product)<br/>buildShopPublicationPath(shopSlug, productRef)
        PC-->>V: Link /shop/{shopSlug}/publication/{slug}-{publicId} state={from}
      end
    else 404 o 400
      AA-->>GS: null
      GS-->>US: null
      US-->>SS: state not-found
      SS-->>V: Navigate replace a /
    else red, 5xx, JSON o forma inválida
      AA-->>GS: Error
      GS-->>US: Error
      US-->>SS: state error
      SS-->>V: ShopStatus de error con «Reintentar tienda» (URL actual)
    end
  end

  Note over V,PS: 2) Detalle /publication/{productRef} o /shop/{shopSlug}/publication/{productRef}
  alt Contexto tienda (ShopPublicationDetail)
    V->>VD: abre desde tarjeta o URL con state.from opcional
    VD->>UP: usePublicationDetail(productRef, { withShop: false })
  else Contexto global (PublicationDetail)
    V->>VD: abre /publication/{productRef}
    VD->>UP: usePublicationDetail(productRef)
  end
  UP->>SU: isUuidIdentifier(productRef)
  alt productRef UUID o vacío
    UP-->>VD: state not-found (sin fetch)
    VD-->>V: PublicationDetailStatus «Publicación no encontrada»
  else productRef válido
    UP->>GP: getPublication({ productRef, signal })
    GP->>CA: GET {VITE_API_BASE_URL}/catalog/publication/{productRef}<br/>Accept JSON · credentials omit
    alt 200 PublicationDetail válido
      CA-->>GP: PublicationDetail (slug, publicId, sellerAccountId, category, images, ...)
      GP->>GP: valida slug y publicId no vacíos
      GP-->>UP: PublicationDetail
      opt Detalle global (withShop: true)
        UP->>GA: getPublicShopByAccount({ sellerAccountId, signal })
        GA->>AA: GET {VITE_API_BASE_URL}/accounts/shops/by-account/{sellerAccountId}<br/>Accept JSON · credentials omit
        alt 200 PublicShop
          AA-->>GA: PublicShop
          GA-->>UP: shop = PublicShop
        else 404, 400, error o aborto
          AA-->>GA: null / Error
          GA-->>UP: shop = null (no afecta el estado success)
        end
      end
      UP-->>VD: state success + shop (resuelto por ShopScope o por cuenta)
      alt Detalle anidado con publicación de otro vendedor
        VD->>VD: isMismatch: publication.sellerAccountId !== shop.sellerAccountId
        VD->>VD: setThemeEnabled(false)
        VD-->>V: PublicationDetailStatus «Publicación no encontrada» sin tema
      else productRef no canónico (slug anterior)
        VD->>SU: isCanonicalProductRef(productRef, publication) === false
        alt Detalle anidado
          VD-->>V: Navigate replace a /shop/{shopSlugVigente}/publication/{slug}-{publicId}<br/>con search, hash y location.state
        else Detalle global
          VD-->>V: Navigate replace a /publication/{slug}-{publicId}<br/>con search, hash y location.state
        end
      else productRef canónico o {publicId}
        VD->>DC: publication + shop
        DC->>PS: shop: PublicShop | null
        PS->>SU: buildShopPath(buildShopSlug(shop))
        PS-->>V: Link «Ver tienda {name}» → /shop/{slug}-{publicId}
      end
    else 404
      CA-->>GP: null
      GP-->>UP: state not-found
      VD-->>V: PublicationDetailStatus «Publicación no encontrada»
    else red, 5xx, JSON o forma inválida
      CA-->>GP: Error
      GP-->>UP: state error
      VD-->>V: PublicationDetailStatus de error con «Reintentar»
    end
  end
```

Observaciones del flujo:

1. `ShopScope` centraliza la resolución por `shopSlug`, la redirección al slug canónico y
   la redirección a `/` cuando la tienda no existe; tanto el catálogo como el detalle
   anidado heredan ese comportamiento.
2. La redirección de tienda conserva el path hijo `/publication/{productRef}`, la query,
   el hash y `location.state`; la redirección de producto conserva query, hash y estado
   de retorno para que «Volver al catálogo» mantenga búsqueda, página y tamaño.
3. Las redirecciones usan `<Navigate replace>`: no agregan entradas al historial, no
   recargan el documento y no dejan estados de carga permanentes ni contenido del slug
   incorrecto.
4. `usePublicationDetail` usa un `AbortController` para la publicación y otro para la
   tienda; una tienda inexistente o fallida deja `shop: null` sin degradar el detalle
   global. En el detalle anidado, si la tienda está en error, el detalle sigue operativo
   sin bloque de tienda.
5. La pertenencia se evalúa con `publication.sellerAccountId` y
   `shop.sellerAccountId`; la incongruencia muestra publicación no encontrada y suprime el
   tema de la tienda.
6. No se modifican `document.title`, el favicon, `src/styles.css` ni los tokens visuales.
   Los estados reutilizan `ShopStatus` y `PublicationDetailStatus` existentes.
