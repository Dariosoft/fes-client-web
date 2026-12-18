# Plan 006 — Categorías en el catálogo de la tienda y en el detalle

Plan técnico para `client-web` en la rama `006/feat-product-categories`. Implementa `specs/006-product-categories/spec.md` sin modificar `spec.md`, sin cambiar manifiestos ni agregar dependencias. Consume `category` de los contratos públicos `GET /catalog/publication` y `GET /catalog/publication/{id}` de `fes-catalog-api`. No modifica `fes-catalog-api`, `fes-panel-api`, `fes-panel-web` ni `fes-infra`.

## Objetivo técnico

Mostrar los productos de la página actual del catálogo de una tienda agrupados por categoría, sin alterar la paginación existente ni agrupar el catálogo general del storefront. Los productos con `category: null` se muestran bajo el grupo «Sin categoria». Cada grupo es una sección colapsable, abierta por defecto y ordenada alfabéticamente de forma ascendente ignorando mayúsculas, con «Sin categoria» al final. En el detalle de publicación (global y anidado de tienda) se muestra una pill con el nombre exacto de la categoría debajo del nombre del producto y antes del precio, solo cuando `category` no es `null`.

La agrupación se calcula en el navegador sobre `items` de la página actual devuelta por la API; no se filtran, ordenan ni recalculan productos ni páginas. La categoría es el único dato nuevo de contrato y se valida estrictamente al leer publicaciones y detalles.

## Decisiones de arquitectura

| Decisión | Motivo | Regla aplicada / RF |
| --- | --- | --- |
| `Publication` y `PublicationDetail` incorporan `category: PublicationCategory \| null` con `PublicationCategory = { id: string; name: string }`. | La categoría viene en la lectura pública de publicaciones y es el único origen de agrupación y de la pill. | `bound-interface-contracts`, `import-type-only`; RF-19 |
| `getPublications` y `getPublication` validan `category` como `null` o `{ id, name }` no vacíos. | Un JSON con forma inválida debe fallar como error de lectura y no renderizar datos corruptos. | `bound-interface-contracts`, `fquery-single-responsibility`; RF-19 |
| La agrupación se implementa como utilidad pura `groupProductsByCategory` colocada junto a `CatalogResults`. | La transformación tiene ramas propias (categoría nula, orden, orden interno) y se prueba aislada de la UI. | `fcomp-single-responsibility`, `test-shared-utilities`; RF-3, RF-5, RF-8, RF-9, RF-10, RF-24 |
| La utilidad agrupa por `category.id`, conserva el orden de entrada dentro de cada grupo, omite grupos vacíos y ordena por nombre con `localeCompare` en español con `sensitivity: 'base'`, dejando el grupo sin categoría al final. | Cumple el orden alfabético ignorando mayúsculas y conserva el orden recibido para la página. | `fcomp-single-responsibility`, `js-index-maps`, `js-early-exit`; RF-3, RF-5, RF-8, RF-9, RF-10, RF-24 |
| `CatalogResults` decide mostrar grupos solo cuando `sellerAccountId` está definido y no vacío. | El catálogo general y la búsqueda global no deben agruparse; el alcance de tienda ya viaja en la prop existente. | `fcomp-props-as-data-boundary`, `bound-feature-isolation`; RF-1, RF-2, RF-11 |
| Se agrega `ProductCategoryGroups` como componente presentacional que renderiza secciones colapsables y reutiliza `ProductGrid`/`ProductCard` sin cambios. | Reutiliza las tarjetas y el enlace de detalle del catálogo; no duplica tarjetas ni lógica de navegación. | `struct-shared-layer`, `import-no-cross-feature`, `fcomp-single-responsibility`; RF-7, RF-12, RF-21 |
| El estado de colapso vive en `ProductCategoryGroups` como conjunto de claves colapsadas, con todas las secciones abiertas por defecto. | Es estado efímero de UI; cada control alterna solo su grupo y el resto se conserva. | `fstate-lift-minimally`, `fstate-reset-on-unmount`, `fcomp-container-presentational`; RF-22, RF-23 |
| Cada grupo usa `<section>` con encabezado `<h2>` que contiene un `<button>` con `aria-expanded`, `aria-controls` y panel con `hidden`. | Ofrece HTML semántico, estado expandido/colapsado accesible y navegación por teclado nativa. | Requisitos no funcionales; RF-6, RF-22, RF-23 |
| La pill se crea como `PublicationCategoryPill` dentro de `shared/components/PublicationDetailContent/`. | El detalle global y el anidado ya comparten `PublicationDetailContent`; una sola pieza garantiza el mismo texto y apariencia. | `struct-shared-layer`, `fcomp-single-responsibility`; RF-14, RF-15, RF-16, RF-17, RF-18 |
| `PublicationDetailContent` renderiza la pill entre el `<h1>` del nombre y el `<p>` del precio, y la oculta cuando `category === null`. | Cumple la posición acordada sin reemplazar ni ocultar el resto del detalle. | `fcomp-single-responsibility`, `fcomp-props-as-data-boundary`; RF-20, RF-25, RF-14, RF-15, RF-16 |
| La copia «Sin categoria» y la etiqueta accesible de la pill viven en los `constants.ts` de sus dueños. | Mantiene los textos de interfaz centralizados y en español, sin abstraer clases ni copias de prueba. | `struct-shared-layer`, `name-descriptive-exports`; RF-6, Requisitos no funcionales |
| No se modifica `ProductCard`, `ProductGridPagination`, `usePublications`, rutas ni `Layout`. | La tarjeta no debe mostrar categoría fuera del encabezado del grupo; la paginación sigue calculándose con `totalPages` de la API. | `bound-minimize-shared-state`; RF-4, RF-13, RF-21 |
| Estilos con utilidades Tailwind en el markup y sin cambios en `src/styles.css` ni dependencias nuevas. | Conserva el lenguaje visual existente y encapsula los estilos en sus dueños. | `fcomp-colocate-styles`; Requisitos no funcionales |

## Contrato público y validación

### `catalog-api`

```http
GET {VITE_API_BASE_URL}/catalog/publication?sellerAccountId={id}&name={term}&page={n}&size={n}
Accept: application/json
credentials: omit
```

```http
GET {VITE_API_BASE_URL}/catalog/publication/{id}
Accept: application/json
credentials: omit
```

Ambas respuestas incorporan `category` en cada publicación:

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
    {
      "id": "image-1",
      "url": "https://cdn.friendly-e-shop.test/zapatillas.webp"
    }
  ]
}
```

- `category` es `{ "id": string, "name": string }` o `null`.
- En `PublicationsResponse`, cada elemento de `items` es una `Publication` con `category`; la forma de la respuesta (`items`, `page`, `size`, `totalItems`, `totalPages`) no cambia.
- En el detalle, `PublicationDetail` incluye `category`; el resto de los campos no cambia.
- `id` y `name` de la categoría deben ser cadenas no vacías cuando `category` no es `null`. `category` ausente o con otra forma invalida la respuesta completa y lanza `Catalog response shape is invalid` / `Publication response shape is invalid` según el cliente.
- El nombre de la categoría se muestra tal como lo entrega la API, sin normalización ni transformación.
- Los parámetros de consulta y la paginación permanecen iguales: la UI no envía filtros de categoría ni altera `page`, `size` o `totalPages`.

**Cubre:** RF-3, RF-4, RF-16, RF-18, RF-19.

## Estructura objetivo

```text
src/app/
├── shared/
│   ├── api/
│   │   └── catalog/
│   │       ├── types.ts                                         # + PublicationCategory y category en Publication/PublicationDetail
│   │       ├── get-publications/
│   │       │   ├── get-publications.ts                          # valida category
│   │       │   └── get-publications.test.ts
│   │       └── get-publication/
│   │           ├── get-publication.ts                           # valida category
│   │           └── get-publication.test.ts
│   └── components/
│       ├── CatalogResults/
│       │   ├── CatalogResults.tsx                               # rama agrupada solo con sellerAccountId
│       │   ├── CatalogResults.test.tsx
│       │   ├── constants.ts                                     # + uncategorizedGroup: 'Sin categoria'
│       │   ├── group-products-by-category/
│       │   │   ├── group-products-by-category.ts
│       │   │   └── group-products-by-category.test.ts
│       │   └── ProductCategoryGroups/
│       │       ├── ProductCategoryGroups.tsx
│       │       └── ProductCategoryGroups.test.tsx
│       └── PublicationDetailContent/
│           ├── PublicationDetailContent.tsx                     # pill entre nombre y precio
│           ├── PublicationDetailContent.test.tsx
│           ├── constants.ts                                     # + etiqueta accesible de categoría
│           └── PublicationCategoryPill/
│               ├── PublicationCategoryPill.tsx
│               └── PublicationCategoryPill.test.tsx
└── views/
    ├── Storefront/Storefront.test.tsx                           # sin grupos en catálogo global
    ├── SellerShop/SellerShop.test.tsx                           # grilla agrupada y búsqueda
    ├── SellerShop/SellerShop.integration.test.tsx               # paginación y navegación agrupada
    ├── PublicationDetail/PublicationDetail.test.tsx             # pill en detalle global
    ├── ShopPublicationDetail/ShopPublicationDetail.test.tsx     # pill en detalle anidado
    └── ... pruebas existentes con fixtures actualizados
```

No se crean rutas nuevas ni se modifican `src/app/routes.tsx`, `Layout`, `ProductCard`, `ProductGrid`, `ProductGridPagination`, `CatalogToolbar`, `usePublications`, `usePublicationDetail` ni `src/styles.css`. Las pruebas existentes que construyen `Publication` o `PublicationDetail` se actualizan con `category` para conservar el typecheck.

## Responsabilidades

| Área | Responsabilidad |
| --- | --- |
| `shared/api/catalog/types.ts` | Definir `PublicationCategory` y agregar `category: PublicationCategory \| null` a `Publication` y `PublicationDetail`. |
| `shared/api/catalog/get-publications` | Validar `category` en cada item de `PublicationsResponse`; conservar URL, credenciales, paginación y errores existentes. |
| `shared/api/catalog/get-publication` | Validar `category` en el detalle; conservar `404 → null`, errores y abortos. |
| `CatalogResults/group-products-by-category` | Agrupar `Publication[]` por categoría, asignar «Sin categoria» a `null`, ordenar grupos y conservar orden interno. |
| `CatalogResults/ProductCategoryGroups` | Renderizar secciones colapsables por grupo con encabezado, botón accesible y `ProductGrid`. |
| `CatalogResults/CatalogResults` | Decidir agrupación según `sellerAccountId`; mantener toolbar, estados, canonicalización y paginación. |
| `PublicationDetailContent/PublicationCategoryPill` | Renderizar la pill con el nombre exacto y etiqueta accesible, o nada si `category` es `null`. |
| `PublicationDetailContent` | Colocar la pill debajo del nombre y antes del precio sin alterar el resto del contenido. |
| `views/Storefront` | Mantener el catálogo global sin agrupación. |
| `views/SellerShop` | Mostrar el catálogo de tienda agrupado por categoría en éxito y búsqueda. |
| `views/PublicationDetail` y `views/ShopPublicationDetail` | Mostrar la misma pill mediante `PublicationDetailContent`. |

**Cubre:** RF-1 a RF-25 (ver matriz de trazabilidad).

## Utilidad `groupProductsByCategory`

`src/app/shared/components/CatalogResults/group-products-by-category/group-products-by-category.ts`:

```ts
export type ProductCategoryGroup = {
  key: string;
  name: string;
  categoryId: string | null;
  products: Publication[];
};

export function groupProductsByCategory(products: Publication[]): ProductCategoryGroup[];
```

Comportamiento:

1. Recorre `products` una sola vez en el orden recibido.
2. Para cada producto con `category !== null`, usa `category.id` como clave de grupo y `category.name` como nombre visible; conserva el orden de aparición dentro del grupo.
3. Para cada producto con `category === null`, usa la clave fija `'uncategorized'` y el nombre `CATALOG_RESULTS_COPY.uncategorizedGroup` (`'Sin categoria'`).
4. No crea grupos vacíos: solo existen las claves con al menos un producto.
5. Ordena los grupos por nombre de forma ascendente ignorando mayúsculas con `name.localeCompare(other.name, 'es', { sensitivity: 'base' })`; ante empate, desempata por `key` para ser determinista.
6. Fuerza el grupo sin categoría (`categoryId === null`) al final, sin importar su nombre.
7. No muta el arreglo de entrada ni los productos.
8. Solo se aplica sobre `items` de la página actual; no conoce ni solicita otras páginas.

**Cubre:** RF-3, RF-5, RF-6, RF-8, RF-9, RF-10, RF-24.

## Componente `ProductCategoryGroups`

`src/app/shared/components/CatalogResults/ProductCategoryGroups/ProductCategoryGroups.tsx`:

```tsx
type ProductCategoryGroupsProps = {
  groups: ProductCategoryGroup[];
  size: number;
  from: CatalogLocation;
};
```

Comportamiento:

1. Mantiene `collapsedKeys` como `Set<string>` local inicializado vacío: todos los grupos están expandidos por defecto.
2. Renderiza un contenedor `flex flex-col gap-6` con una `<section>` por grupo, usando `group.key` como `key` de React.
3. Cada `<section>` tiene `aria-labelledby` apuntando al `useId` de su encabezado.
4. El encabezado es un `<h2>` que contiene un `<button type="button">` con `aria-expanded={!isCollapsed}`, `aria-controls={panelId}`, área mínima de 44 px, foco visible y el nombre del grupo.
5. El botón incluye un icono `ChevronDown` de `lucide-react` con `aria-hidden="true"` y rotación visual cuando está colapsado; el nombre es el texto accesible del control.
6. El botón alterna su clave en `collapsedKeys` sin modificar las demás claves; cada grupo conserva sus productos al volver a expandirse.
7. El panel tiene `id={panelId}`, `hidden={isCollapsed}` y contiene `<ProductGrid products={group.products} size={size} from={from} />`.
8. No renderiza la categoría en las tarjetas: `ProductCard`/`ProductGrid` no reciben ni muestran `category`.
9. Si no hay grupos, no renderiza secciones vacías.

**Cubre:** RF-6, RF-7, RF-12, RF-21, RF-22, RF-23, RF-24.

## Integración en `CatalogResults`

`src/app/shared/components/CatalogResults/CatalogResults.tsx`:

1. Conserva la lectura de `name`, `page`, `size`, `shouldCanonicalizeSearch`, `usePublications`, `totalPages`, `isPageOutOfRange`, `shouldShowLoading` y la canonicalización con `replace`.
2. Define el alcance de tienda con la misma regla que `getPublications`: `sellerAccountId !== undefined && sellerAccountId !== ''`.
3. En `content.kind === 'grid'`:
   - Si es catálogo de tienda, deriva `groups = groupProductsByCategory(content.products)` y renderiza `<ProductCategoryGroups groups={groups} size={size} from={from} />`.
   - Si es catálogo general, renderiza `<ProductGrid products={content.products} size={size} from={from} />` sin agrupar.
4. En `loading`, `error` y `empty` se mantiene exactamente el render actual de `ProductGridStatus` y no se muestran grupos.
5. `CatalogToolbar` sigue recibiendo `page`, `totalPages` y `onSelectPage` calculados sobre el `totalPages` de la API; la paginación no cambia.
6. `handleSelectPage` conserva `name` y `size`; `handleSelectSize` fija `page: 1` y conserva `name`; la URL sigue usando `buildCatalogSearchParams`.
7. La búsqueda dentro de la tienda usa el mismo `CatalogResults` con `sellerAccountId` y `name`, por lo que los resultados de la página se agrupan de forma consistente.
8. Las tarjetas de cada grupo reciben el mismo `from` y conservan el enlace y la activación por teclado existentes.

**Cubre:** RF-1, RF-2, RF-3, RF-4, RF-5, RF-7, RF-8, RF-9, RF-10, RF-11, RF-12, RF-13, RF-21, RF-22, RF-24.

## Pill de categoría en el detalle

### `PublicationCategoryPill`

`src/app/shared/components/PublicationDetailContent/PublicationCategoryPill/PublicationCategoryPill.tsx`:

```tsx
type PublicationCategoryPillProps = {
  category: PublicationCategory | null;
};
```

Comportamiento:

1. Si `category === null`, retorna `null` y no renderiza ningún nodo.
2. Si existe categoría, renderiza un `<span>` con el texto visible exactamente igual a `category.name`.
3. Expone una etiqueta accesible en español, por ejemplo `aria-label={`${PUBLICATION_DETAIL_COPY.categoryLabel}: ${category.name}`}`.
4. Aplica una apariencia de pill con utilidades Tailwind coherentes con el lenguaje visual: `inline-flex w-fit max-w-full min-w-0 items-center rounded-full border-2 border-border bg-muted px-3 py-1 font-display text-xs font-semibold text-foreground sm:text-sm`, con ajuste de texto largo (`whitespace-normal break-words`) para no desbordar desde 320 px.
5. No oculta ni reemplaza ningún otro dato del detalle y no interactúa ni navega.

**Cubre:** RF-14, RF-15, RF-16, RF-17, RF-18, RF-20, RF-25.

### Integración en `PublicationDetailContent`

`src/app/shared/components/PublicationDetailContent/PublicationDetailContent.tsx`:

1. Mantiene el orden actual del contenido y agrega `<PublicationCategoryPill category={publication.category} />` inmediatamente después del `<h1>` del nombre y antes del `<p>` del precio.
2. Conserva sin cambios galería, precio, stock, descripción, bloque de tienda y layout responsive.
3. `PublicationDetail` y `ShopPublicationDetail` siguen usando este mismo componente compartido, por lo que muestran el mismo texto y apariencia de la pill cuando la publicación tiene categoría y ninguno cuando es `null`.
4. La pill no modifica `document.title` ni el favicon.

**Cubre:** RF-14, RF-15, RF-16, RF-17, RF-18, RF-20, RF-25.

## Estados y mensajes

| Estado | Condición | Render |
| --- | --- | --- |
| Catálogo de tienda cargando | `PublicationsState.status === 'loading'` o canonicalización pendiente | `ProductGridStatus` de carga; sin grupos. |
| Catálogo de tienda con error | `PublicationsState.status === 'error'` | `ProductGridStatus` de error con reintento; sin grupos. |
| Catálogo de tienda vacío | `totalItems === 0` | `ProductGridStatus` de vacío o búsqueda sin coincidencias; sin grupos. |
| Catálogo de tienda con resultados | `sellerAccountId` no vacío y `totalItems > 0` | `ProductCategoryGroups` con secciones abiertas por defecto; sin grupos vacíos. |
| Catálogo de tienda con todos sin categoría | Todos los items con `category: null` | Un único grupo «Sin categoria». |
| Catálogo de tienda con todos categorizados | Ningún item con `category: null` | Solo grupos de categoría; no aparece «Sin categoria». |
| Catálogo general con resultados | Sin `sellerAccountId` y `totalItems > 0` | `ProductGrid` plano; sin grupos. |
| Detalle con categoría | `publication.category !== null` | Pill con nombre exacto debajo del nombre y antes del precio. |
| Detalle sin categoría | `publication.category === null` | No se renderiza la pill; resto del detalle intacto. |

- «Sin categoria» se toma de `CATALOG_RESULTS_COPY.uncategorizedGroup` y es el texto exacto del encabezado del grupo sin categoría.
- La etiqueta accesible de la pill se toma de `PUBLICATION_DETAIL_COPY.categoryLabel`.
- No se crean mensajes ni estados de carga nuevos.

**Cubre:** RF-5, RF-6, RF-9, RF-13, RF-16, RF-22, RF-24.

## Accesibilidad, responsive y rendimiento

- HTML semántico: `<section aria-labelledby>` por grupo, encabezado `<h2>`, control `<button>` con `aria-expanded` y `aria-controls`, panel con `hidden`.
- Navegación por teclado: el botón de cada grupo se opera con Enter y Espacio de forma nativa; el foco visible usa `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`.
- El botón de grupo tiene área operativa de al menos 44 px (`min-h-11`); la pill tiene `max-w-full` y ajuste de palabra para nombres largos desde 320 px.
- Los encabezados largos usan `min-w-0` y `break-words` para no desbordar.
- La grilla conserva los breakpoints y el comportamiento responsive existentes.
- La agrupación es una transformación lineal sobre como máximo una página de productos (`size` ≤ 100); no hay N+1, polling ni lecturas adicionales.
- No se define estado global ni se eleva el colapso fuera de `ProductCategoryGroups`; el estado se reinicia al desmontar.
- No se modifican tokens de `src/styles.css` ni el lenguaje visual; solo se agregan utilidades Tailwind en los componentes nuevos.
- Solo se consume `VITE_API_BASE_URL`; no se agregan secretos, telemetría ni variables de entorno.

**Cubre:** Requisitos no funcionales y RF-6, RF-7, RF-17, RF-20, RF-21, RF-22, RF-23, RF-25.

## Estrategia de pruebas

| Nivel | Archivos | Qué verifica |
| --- | --- | --- |
| Cliente de publicaciones | `get-publications.test.ts` | Respuesta válida con `category` objeto y con `category: null`; rechazo cuando `category` falta, no es objeto, o `id`/`name` están vacíos; se conservan URL, `sellerAccountId`, `name`, `page`, `size`, errores y aborto. |
| Cliente de detalle | `get-publication.test.ts` | Detalle válido con `category` objeto y `null`; rechazo de `category` ausente o inválida; se conservan 404, errores y aborto. |
| Utilidad de agrupación | `group-products-by-category.test.ts` | Agrupación por `category.id`; `null` en «Sin categoria»; orden alfabético ignorando mayúsculas; «Sin categoria» al final; orden interno preservado; sin grupos vacíos; todos sin categoría; todos categorizados; no mutación del arreglo. |
| Componente de grupos | `ProductCategoryGroups.test.tsx` | Cada grupo inicia abierto (`aria-expanded="true"`, panel visible); el botón alterna solo su grupo y conserva los productos al reexpandir; encabezados con nombre exacto o «Sin categoria»; tarjetas sin texto de categoría; enlace de tarjeta conserva destino de tienda; foco y accesibilidad por rol/nombre. |
| Grilla compartida | `CatalogResults.test.tsx` | Con `sellerAccountId` agrupa; sin `sellerAccountId` no agrupa; con búsqueda en tienda agrupa; loading/error/empty no muestran grupos; paginación y cambio de tamaño no cambian; `totalPages` de la API se conserva; grupo sin categoría solo aparece si hay items `null`. |
| Catálogo general | `Storefront.test.tsx` | Con productos categorizados no se renderizan encabezados de grupo; se mantiene la grilla plana, búsqueda, paginación y estados existentes. |
| Pill | `PublicationCategoryPill.test.tsx` | Con categoría muestra el nombre exacto y etiqueta accesible; con `null` no renderiza nada; nombre largo se renderiza completo. |
| Contenido de detalle | `PublicationDetailContent.test.tsx` | La pill queda entre el nombre (`h1`) y el precio en el orden del DOM; con `category: null` no aparece; galería, precio, stock, descripción y tienda permanecen. |
| Detalle global | `PublicationDetail.test.tsx` | Muestra la pill con categoría; no la muestra con `category: null`; no cambia el resto del detalle. |
| Detalle de tienda | `ShopPublicationDetail.test.tsx` | Muestra la misma pill con el mismo texto y apariencia que el detalle global; no la muestra con `category: null`; conserva pertenencia y tema. |
| Tienda | `SellerShop.test.tsx` | En éxito agrupa por categoría; con búsqueda agrupa; no muestra grupos en loading/error/empty; «Sin categoria» aparece solo cuando corresponde; la paginación existente sigue visible. |
| Integración | `SellerShop.integration.test.tsx` | Catálogo de tienda agrupado → tarjeta → detalle anidado con pill; cambio de página reagrupa solo los productos de la nueva página y conserva `name`/`size`; búsqueda dentro de la tienda agrupa; salir al catálogo global no agrupa. |
| Regresión de fixtures | Pruebas existentes que tipan `Publication`/`PublicationDetail` (`ProductCard`, `ProductGrid`, `usePublications`, `usePublicationDetail`, `PublicationDetail`, `ShopPublicationDetail`, `SellerShop`, `Storefront`) | Todos los fixtures incluyen `category: null` u objeto válido para mantener typecheck y comportamiento previo. |

- Cadena de búsqueda y grupo: strings esperados explícitos en los tests de contrato (`'Sin categoria'`, nombre de categoría) para detectar cambios accidentales.
- Cobertura mínima exigida por el repo: 90 % de líneas (`npm run coverage:check`).
- Verificación final con `npm run verify` (lint, cobertura con umbral y build de producción).

## Trazabilidad de RF

| RF | Cobertura técnica |
| --- | --- |
| RF-1 | `CatalogResults` deriva `ProductCategoryGroups` cuando hay `sellerAccountId` en el catálogo de tienda. |
| RF-2 | `CatalogResults` sin `sellerAccountId` renderiza `ProductGrid` plano; `Storefront` no agrupa. |
| RF-3 | `groupProductsByCategory` solo recibe `content.products` de la página actual; no realiza lecturas adicionales. |
| RF-4 | `totalPages`, `CatalogToolbar`, `handleSelectPage` y `handleSelectSize` se conservan sin cambios sobre el total de la API. |
| RF-5 | La utilidad asigna `category: null` al grupo con nombre `CATALOG_RESULTS_COPY.uncategorizedGroup` («Sin categoria»). |
| RF-6 | Cada sección muestra un `<h2>` con el nombre de la categoría o «Sin categoria». |
| RF-7 | `ProductCategoryGroups` renderiza `ProductGrid` con las mismas `ProductCard` del catálogo. |
| RF-8 | La utilidad recorre `products` en orden y hace push a cada grupo, preservando el orden recibido. |
| RF-9 | El grupo «Sin categoria» solo se crea cuando existe al menos un producto con `category: null`. |
| RF-10 | La utilidad crea grupos únicamente a partir de productos existentes; no genera grupos vacíos. |
| RF-11 | La búsqueda en tienda pasa por el mismo `CatalogResults` con `sellerAccountId` y `name`, por lo que agrupa igual. |
| RF-12 | `ProductCategoryGroups` reutiliza `ProductGrid`/`ProductCard` con el mismo `from` y enlace al detalle de tienda. |
| RF-13 | `CatalogResults` solo renderiza grupos en `content.kind === 'grid'`; loading, error y empty conservan `ProductGridStatus`. |
| RF-14 | `PublicationDetailContent` (usado por `PublicationDetail`) renderiza `PublicationCategoryPill` cuando hay categoría. |
| RF-15 | `PublicationDetailContent` (usado por `ShopPublicationDetail`) renderiza `PublicationCategoryPill` cuando hay categoría. |
| RF-16 | `PublicationCategoryPill` retorna `null` cuando `category === null`, cubriendo ambas vistas de detalle. |
| RF-17 | Ambas vistas comparten `PublicationDetailContent` y `PublicationCategoryPill`, mismo texto y clases. |
| RF-18 | La pill renderiza `{category.name}` sin transformación. |
| RF-19 | `getPublications` y `getPublication` leen y validan `category`; tipos `Publication`/`PublicationDetail` lo exponen como único origen. |
| RF-20 | La pill se inserta entre nombre y precio; el resto del contenido de `PublicationDetailContent` permanece. |
| RF-21 | `ProductCard` y `ProductGrid` no reciben ni renderizan `category`; la categoría solo aparece en encabezados de grupo y pill. |
| RF-22 | `ProductCategoryGroups` inicializa `collapsedKeys` vacío: todas las secciones abiertas por defecto. |
| RF-23 | El `<button>` de cada sección con `aria-expanded` alterna solo su clave en `collapsedKeys`. |
| RF-24 | La utilidad ordena con `localeCompare('es', { sensitivity: 'base' })` y coloca el grupo `categoryId === null` al final. |
| RF-25 | `PublicationDetailContent` ubica `<PublicationCategoryPill>` después del `<h1>` del nombre y antes del `<p>` del precio. |

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Fixtures existentes sin `category` rompen el typecheck o la validación estricta. | Se actualizan todos los fixtures de pruebas con `category: null` u objeto válido en la primera tarea de contrato y se ejecuta la suite completa. |
| Categorías con el mismo nombre en distinta capitalización se separan por error. | La agrupación usa `category.id` como clave; el contrato garantiza unicidad por vendedor y el orden usa `sensitivity: 'base'`. |
| «Sin categoria» queda ordenado alfabéticamente en medio de las categorías. | La utilidad fuerza el grupo sin categoría al final después de ordenar los grupos categorizados. |
| La paginación o el estado vacío cambian por introducir grupos. | Los grupos se renderizan solo en `content.kind === 'grid'`; `totalPages` y la toolbar siguen usando el estado de `usePublications`. |
| La categoría aparece en las tarjetas. | `ProductCard` y `ProductGrid` no se modifican ni reciben `category`; una prueba verifica que las tarjetas no contienen el nombre de la categoría fuera del encabezado. |
| Nombres largos desbordan en 320 px. | Botón/encabezado con `min-w-0 break-words`; pill con `max-w-full whitespace-normal break-words`; verificación manual en móvil y escritorio. |
| Colapsar un grupo afecta a otros o se pierde el estado. | `collapsedKeys` es un `Set<string>` por clave de grupo y cada toggle solo modifica su clave; el panel conserva los productos con `hidden`. |
| El catálogo general se agrupa por descuido. | La rama de grupos exige `sellerAccountId` definido y no vacío; `Storefront` no pasa `sellerAccountId` y tiene prueba de regresión. |
| Pill distinta entre detalle global y de tienda. | Una sola pieza compartida en `PublicationDetailContent` usada por ambas vistas, cubierta por pruebas de ambos detalles. |
| Forma `category` divergente entre APIs. | Validación estricta alineada al contrato `{ id, name } | null` con pruebas de contrato explícitas en ambos clientes. |
| Cobertura insuficiente en ramas de categoría nula/inválida. | Pruebas directas de clientes, utilidad, componentes y vistas; `npm run coverage:check`. |

## Verificación

- `npm test` (unitarios, lint y build de producción).
- `npm run coverage` y `npm run coverage:check` (mínimo 90 % de líneas).
- `npm run verify` como cierre completo.
- Comprobación manual en 320 px, tablet y escritorio:
  - Catálogo de tienda con varias categorías: secciones abiertas por defecto, orden alfabético ignorando mayúsculas.
  - Productos con `category: null` agrupados bajo «Sin categoria» al final; no aparece si no hay ninguno.
  - Catálogo de tienda con todos sin categoría: solo «Sin categoria».
  - Colapsar y expandir un grupo: conserva productos y no cambia el resto.
  - Búsqueda dentro de la tienda: mantiene la agrupación.
  - Cambio de página y de tamaño: la agrupación se recalcula sobre la nueva página y la paginación conserva su comportamiento.
  - Catálogo general `/`: sin encabezados de grupo ni cambios en tarjetas.
  - Detalle de storefront y detalle de tienda del vendedor: pill debajo del nombre y antes del precio con el nombre exacto; ausente cuando no hay categoría.
  - Nombre de categoría largo en pill y encabezado sin desbordar.
- Navegación por teclado y foco visible en los controles de cada grupo y en las tarjetas.
- Confirmar que `document.title` y el favicon no cambian.

## Fuera de alcance

- Crear, editar, eliminar o gestionar categorías (responsabilidad de `fes-panel-web`, `fes-panel-api` y `fes-catalog-api`).
- Asignar o quitar categorías desde el storefront.
- Modificar `fes-catalog-api`, `fes-panel-api`, `fes-panel-web`, `fes-account-api` o `fes-infra`.
- Agrupar el catálogo general del storefront.
- Filtrar, buscar, ordenar o navegar por categoría.
- Crear páginas de categoría o listados propios de una categoría.
- Mostrar la categoría en las tarjetas de la grilla fuera del encabezado del grupo.
- Cambiar el orden de los productos dentro de un grupo.
- Rediseño general del storefront, del header, de las tarjetas, del detalle o del lenguaje visual.
- Cambiar el título de la pestaña o el favicon del navegador.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Autenticación, Keycloak u otros flujos de negocio no descritos en la spec.
- Actualización automática en vivo cuando cambian las categorías o las publicaciones.
