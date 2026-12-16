# UML 006 — Categorías en el catálogo de la tienda y en el detalle

Diagramas del desarrollo planificado para `client-web`. Reflejan los archivos, rutas,
contratos y flujos de `spec.md`, `plan.md` y `tasks.md`. Los identificadores de Mermaid
conservan los nombres reales previstos en el código. No se inventan capas ni servicios
fuera de este repositorio.

## Estructura de módulos

```text
src/app/
├── shared/
│   ├── api/
│   │   └── catalog/
│   │       ├── types.ts                                         # PublicationCategory; category en Publication/PublicationDetail
│   │       ├── get-publications/
│   │       │   ├── get-publications.ts                          # valida category
│   │       │   └── get-publications.test.ts
│   │       └── get-publication/
│   │           ├── get-publication.ts                           # valida category
│   │           └── get-publication.test.ts
│   └── components/
│       ├── CatalogResults/
│       │   ├── CatalogResults.tsx                               # agrupa solo con sellerAccountId
│       │   ├── CatalogResults.test.tsx
│       │   ├── constants.ts                                     # uncategorizedGroup: 'Sin categoria'
│       │   ├── group-products-by-category/
│       │   │   ├── group-products-by-category.ts
│       │   │   └── group-products-by-category.test.ts
│       │   ├── ProductCategoryGroups/
│       │   │   ├── ProductCategoryGroups.tsx
│       │   │   └── ProductCategoryGroups.test.tsx
│       │   ├── ProductGrid/ProductGrid.tsx                      # sin cambios
│       │   ├── ProductCard/ProductCard.tsx                      # sin cambios; no muestra categoría
│       │   ├── CatalogToolbar/CatalogToolbar.tsx                # sin cambios
│       │   ├── ProductGridPagination/ProductGridPagination.tsx  # sin cambios
│       │   └── ProductGridStatus/ProductGridStatus.tsx          # sin cambios
│       └── PublicationDetailContent/
│           ├── PublicationDetailContent.tsx                     # pill entre nombre y precio
│           ├── PublicationDetailContent.test.tsx
│           ├── constants.ts                                     # categoryLabel
│           └── PublicationCategoryPill/
│               ├── PublicationCategoryPill.tsx
│               └── PublicationCategoryPill.test.tsx
└── views/
    ├── Storefront/Storefront.tsx                                # catálogo global sin agrupar
    ├── SellerShop/SellerShop.tsx                                # catálogo de tienda agrupado
    ├── PublicationDetail/PublicationDetail.tsx                  # detalle global con pill
    └── ShopPublicationDetail/ShopPublicationDetail.tsx          # detalle anidado con pill
```

No se agregan rutas ni se modifican `src/app/routes.tsx`, `Layout`, `usePublications`,
`usePublicationDetail`, `ProductCard`, `ProductGrid`, `CatalogToolbar` ni
`ProductGridPagination`.

## Rutas

| Ruta | Vista | Layout | Agrupación | Pill de categoría |
| --- | --- | --- | --- | --- |
| `/` | `Storefront` | `Layout` | No | No aplica |
| `/publication/:id` | `PublicationDetail` | `Layout` | No aplica | Sí, si `category !== null` |
| `/shop/:sellerAccountId` | `ShopScope` → `SellerShop` | `Layout` | Sí, sobre la página actual | No aplica |
| `/shop/:sellerAccountId/publication/:id` | `ShopScope` → `ShopPublicationDetail` | `Layout` | No aplica | Sí, si `category !== null` |

La agrupación depende de que `CatalogResults` reciba `sellerAccountId` no vacío. El
catálogo global y la búsqueda global no reciben `sellerAccountId` y conservan la grilla
plana.

## Composición de componentes, utilidades y clientes

```mermaid
flowchart TB
  Layout["Layout<br/>header + Outlet"] --> Storefront["Storefront<br/>ruta /"]
  Layout --> Detail["PublicationDetail<br/>/publication/:id"]
  Layout --> Scope["ShopScope<br/>/shop/:sellerAccountId"]
  Scope --> SellerShop["SellerShop<br/>index"]
  Scope --> ShopDetail["ShopPublicationDetail<br/>publication/:id"]

  Storefront --> CatalogResults["CatalogResults<br/>sellerAccountId opcional"]
  SellerShop --> CatalogResults
  CatalogResults --> PubHook["usePublications"]
  CatalogResults --> Toolbar["CatalogToolbar<br/>paginación y tamaño"]
  CatalogResults --> GridStatus["ProductGridStatus<br/>loading · error · empty"]
  CatalogResults --> IsShop{"sellerAccountId no vacío"}

  IsShop -->|sí| GroupUtil["groupProductsByCategory<br/>página actual"]
  IsShop -->|no| ProductGrid["ProductGrid<br/>grilla plana"]
  GroupUtil --> Groups["ProductCategoryGroups<br/>secciones colapsables"]
  Groups --> GroupButton["button aria-expanded/aria-controls<br/>abierto por defecto"]
  Groups --> ProductGrid
  ProductGrid --> Card["ProductCard<br/>sin categoría visible"]

  Detail --> DetailContent["PublicationDetailContent"]
  ShopDetail --> DetailContent
  DetailContent --> Pill["PublicationCategoryPill<br/>name exacto o null"]
  Pill --> PubCategory["PublicationCategory<br/>{ id, name } | null"]

  PubHook --> GetPublications["getPublications<br/>valida category"]
  Detail --> UseDetail["usePublicationDetail"]
  ShopDetail --> UseDetail
  UseDetail --> GetPublication["getPublication<br/>valida category"]
  GetPublications --> BaseUrl["getApiBaseUrl<br/>VITE_API_BASE_URL"]
  GetPublication --> BaseUrl
  GetPublications --> CatalogApi["catalog-api"]
  GetPublication --> CatalogApi
```

- `CatalogResults` mantiene la lógica de URL, canonicalización y paginación existente; solo
  cambia la rama de presentación de la grilla.
- `ProductCategoryGroups` reutiliza `ProductGrid` y `ProductCard` sin introducir una tarjeta
  nueva ni exponer `category` en las tarjetas.
- `PublicationDetailContent` es compartido por el detalle global y el detalle anidado de
  tienda; ambos reutilizan la misma pill.

## Modelo de datos y contrato

```mermaid
classDiagram
  class PublicationCategory {
    +string id
    +string name
  }

  class Publication {
    +string id
    +string name
    +number price
    +string currency
    +number|null stock
    +PublicationCategory|null category
    +List~ProductImage~ images
  }

  class ProductImage {
    +string id
    +string url
  }

  class PublicationDetail {
    +string id
    +string name
    +number price
    +string currency
    +number|null stock
    +string|null description
    +string sellerAccountId
    +PublicationCategory|null category
    +List~ProductImage~ images
  }

  class PublicationsResponse {
    +List~Publication~ items
    +number page
    +number size
    +number totalItems
    +number totalPages
  }

  class ProductCategoryGroup {
    +string key
    +string name
    +string|null categoryId
    +List~Publication~ products
  }

  class GroupProductsByCategory {
    +groupProductsByCategory(products) List~ProductCategoryGroup~
  }

  class GetPublications {
    +getPublications(input) PublicationsResponse
  }

  class GetPublication {
    +getPublication(input) PublicationDetail|null
  }

  class PublicationCategoryPill {
    +PublicationCategory|null category
  }

  class PublicationDetailContent {
    +PublicationDetail publication
    +PublicShop|null shop
  }

  class CatalogResults {
    +string sellerAccountId
    +EmptyCopy emptyCatalog
  }

  class ProductCategoryGroups {
    +List~ProductCategoryGroup~ groups
    +number size
    +CatalogLocation from
  }

  PublicationsResponse *-- Publication
  Publication *-- ProductImage
  PublicationDetail *-- ProductImage
  Publication --> PublicationCategory
  PublicationDetail --> PublicationCategory
  PublicationDetailContent --> PublicationDetail
  PublicationDetailContent --> PublicationCategoryPill
  PublicationCategoryPill ..> PublicationCategory
  CatalogResults ..> GetPublications
  GetPublications ..> PublicationsResponse
  GetPublication ..> PublicationDetail
  CatalogResults ..> GroupProductsByCategory
  GroupProductsByCategory ..> ProductCategoryGroup
  ProductCategoryGroup o-- Publication
  CatalogResults --> ProductCategoryGroups
  ProductCategoryGroups --> ProductCategoryGroup
```

- `Publication.category` y `PublicationDetail.category` son `{ id, name } | null`; `id` y
  `name` son cadenas no vacías cuando no es `null`.
- `ProductCategoryGroup.key` es `category.id` para categorías y `'uncategorized'` para
  productos sin categoría; `categoryId` es `null` solo en ese grupo.
- `ProductCategoryGroup.name` es el nombre exacto de la categoría o
  `CATALOG_RESULTS_COPY.uncategorizedGroup` («Sin categoria»).
- `PublicationDetailContent` renderiza la pill con `category.name` exacto; con `null` no
  renderiza la pill.

### Contrato HTTP

| Operación | Método | Path | Respuesta exitosa | Credenciales |
| --- | --- | --- | --- | --- |
| Leer publicaciones del catálogo global | GET | `/catalog/publication?name&page&size` | `200 PublicationsResponse` con `items[].category` | `omit` |
| Leer publicaciones de una tienda | GET | `/catalog/publication?sellerAccountId&name&page&size` | `200 PublicationsResponse` con `items[].category` | `omit` |
| Leer detalle de publicación | GET | `/catalog/publication/{id}` | `200 PublicationDetail` con `category` | `omit` |

El host se resuelve con `getApiBaseUrl()` a partir de `VITE_API_BASE_URL`. Las lecturas
envían `Accept: application/json` y `credentials: 'omit'`, sin cookies de sesión. No se
agregan parámetros de categoría ni endpoints nuevos.

Formas JSON citadas por el plan:

```json
{
  "items": [
    {
      "id": "product-1",
      "name": "Zapatillas urbanas",
      "price": 45999.5,
      "currency": "ARS",
      "stock": 3,
      "category": { "id": "cat-1", "name": "Calzado" },
      "images": [
        { "id": "image-1", "url": "https://cdn.friendly-e-shop.test/zapatillas.webp" }
      ]
    },
    {
      "id": "product-2",
      "name": "Billetera de cuero",
      "price": 18999,
      "currency": "ARS",
      "stock": null,
      "category": null,
      "images": []
    }
  ],
  "page": 1,
  "size": 24,
  "totalItems": 2,
  "totalPages": 1
}
```

```json
{
  "id": "product-1",
  "name": "Zapatillas urbanas",
  "price": 45999.5,
  "currency": "ARS",
  "stock": 3,
  "description": "Suela de goma, talle 42, uso diario.",
  "sellerAccountId": "seller-1",
  "category": { "id": "cat-1", "name": "Calzado" },
  "images": [
    { "id": "image-1", "url": "https://cdn.friendly-e-shop.test/zapatillas.webp" }
  ]
}
```

## Flujo principal: catálogo de tienda agrupado → detalle con pill

```mermaid
sequenceDiagram
  actor V as Visitante
  participant SS as SellerShop
  participant CR as CatalogResults
  participant UP as usePublications
  participant GP as getPublications
  participant CA as catalog-api
  participant GU as groupProductsByCategory
  participant PG as ProductCategoryGroups
  participant Grid as ProductGrid
  participant Card as ProductCard
  participant SD as ShopPublicationDetail
  participant DC as PublicationDetailContent
  participant Pill as PublicationCategoryPill
  participant UD as usePublicationDetail
  participant GPD as getPublication

  V->>SS: abre /shop/:sellerAccountId?name&page&size
  SS->>CR: CatalogResults con sellerAccountId y emptyCatalog
  CR->>UP: usePublications({ sellerAccountId, name, page, size })
  UP->>GP: getPublications(input)
  GP->>CA: GET /catalog/publication?sellerAccountId&name&page&size<br/>Accept JSON, credentials omit

  alt 200 con forma válida y totalItems > 0
    CA-->>GP: PublicationsResponse con items[].category
    GP->>GP: valida category { id, name } | null
    GP-->>UP: PublicationsResponse
    UP-->>CR: state success (items de la página actual)
    CR->>CR: totalPages = data.totalPages<br/>toolbar y paginación sin cambios
    CR->>GU: groupProductsByCategory(items)
    GU-->>CR: grupos ordenados A-Z + «Sin categoria» al final
    CR->>PG: groups, size, from
    PG->>PG: todas las secciones abiertas por defecto
    PG-->>V: encabezados con button aria-expanded/aria-controls
    PG->>Grid: productos de cada grupo
    Grid->>Card: tarjeta sin categoría visible
    Card-->>V: tarjeta con enlace a /shop/:sellerAccountId/publication/:id
  else 200 sin publicaciones
    CA-->>GP: items [] totalItems 0
    GP-->>UP: PublicationsResponse vacío
    UP-->>CR: state success vacío
    CR-->>V: ProductGridStatus de vacío o búsqueda; sin grupos
  else red, 5xx o JSON/formas inválidas
    CA-->>GP: error
    GP-->>UP: Error
    UP-->>CR: state error
    CR-->>V: ProductGridStatus de error con «Reintentar»; sin grupos
  end

  alt visitante colapsa o expande un grupo
    V->>PG: activa button del grupo
    PG->>PG: alterna solo esa clave en collapsedKeys
    PG-->>V: panel hidden o visible; resto de grupos sin cambios
  end

  alt visitante cambia de página o tamaño
    V->>CR: selecciona página o tamaño
    CR->>CR: setSearchParams conserva name/size o fija page 1
    CR->>UP: nueva consulta de la misma tienda
    UP->>GP: getPublications con nuevos page/size
    GP->>CA: GET /catalog/publication?sellerAccountId&name&page&size
    CA-->>GP: nueva página
    GP-->>UP: PublicationsResponse
    UP-->>CR: nueva página
    CR->>GU: groupProductsByCategory(items de la nueva página)
    GU-->>CR: grupos solo con productos de la nueva página
  end

  V->>Card: activa tarjeta de un grupo
  Card->>SD: navega a /shop/:sellerAccountId/publication/:id con from
  SD->>UD: usePublicationDetail(id, { withShop: false })
  UD->>GPD: getPublication({ id })
  GPD->>CA: GET /catalog/publication/{id}<br/>Accept JSON, credentials omit
  CA-->>GPD: PublicationDetail con category
  GPD->>GPD: valida category { id, name } | null
  GPD-->>UD: PublicationDetail
  UD-->>SD: state success
  SD->>DC: PublicationDetailContent con publication
  DC->>Pill: category = publication.category
  alt category !== null
    Pill-->>V: pill con category.name debajo del nombre y antes del precio
  else category === null
    Pill-->>V: no renderiza pill
  end
```

Observaciones del flujo:

1. La agrupación se calcula exclusivamente sobre `items` de la página actual; no se unen
   productos de otras páginas ni se consulta la API por categoría.
2. La paginación sigue dependiendo de `totalPages` de la respuesta de `catalog-api`; cambiar
   de página o de tamaño vuelve a consultar y reagrupa la nueva página.
3. En el catálogo de tienda con búsqueda, `CatalogResults` sigue recibiendo `sellerAccountId`
   y `name`, por lo que la agrupación se mantiene.
4. Los estados de carga, error y vacío pasan por `ProductGridStatus` sin renderizar grupos.
5. `ProductCard` no recibe ni muestra `category`; la categoría solo aparece en los
   encabezados de grupo y en la pill del detalle.
6. La pill se renderiza en `PublicationDetailContent`, compartido por el detalle global y el
   anidado, con el mismo texto y apariencia. El detalle global reutiliza el mismo componente
   vía `PublicationDetail` y `usePublicationDetail`.

## Reglas de agrupación y presentación

| Entrada de la página actual | Grupos resultantes |
| --- | --- |
| Productos con categorías «Zapatillas», «Accesorios» y «Bolsos» | «Accesorios», «Bolsos», «Zapatillas» (orden alfabético ascendente, sin distinguir mayúsculas). |
| Productos con categoría `null` y categorías «Accesorios» y «Bolsos» | «Accesorios», «Bolsos», «Sin categoria» (al final). |
| Todos los productos con `category: null` | Un único grupo «Sin categoria». |
| Todos los productos con categoría no nula | Solo grupos de categoría; no se muestra «Sin categoria». |
| Página sin productos | Estado vacío existente; sin grupos. |
| Productos categorizados en `/` o búsqueda global | `ProductGrid` plano; sin grupos. |

- Dentro de cada grupo, los productos conservan el orden recibido para la página actual.
- Cada grupo se representa con `<section aria-labelledby>`, encabezado `<h2>` y `<button>`
  con `aria-expanded` y `aria-controls`; el panel usa `hidden` cuando está colapsado.
- Todas las secciones inician abiertas; alternar una no modifica las demás.
- La pill se muestra con el nombre exacto de la categoría y una etiqueta accesible en
  español; no reemplaza ni oculta otros datos del detalle.
- El detalle mantiene el orden: nombre (`h1`), pill de categoría, precio, stock,
  descripción y tienda.
- No se modifican `document.title` ni el favicon.
