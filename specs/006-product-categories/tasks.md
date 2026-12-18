# Tasks 006 — Categorías en el catálogo de la tienda y en el detalle

Desglose incremental de `specs/006-product-categories/plan.md`. Cada tarea está pensada para 20–30 minutos e incluye sus pruebas. No se modifican manifiestos ni dependencias. Completar en el orden de dependencias.

## Contrato de categoría

- [x] **T1. Ampliar los tipos de catálogo y la validación de `getPublications` y `getPublication` con `category`.**
  **Depende de:** nada.
  **Cubre:** RF-5, RF-16, RF-19.
  **Done when:** `PublicationCategory = { id: string; name: string }` existe en `shared/api/catalog/types.ts`; `Publication` y `PublicationDetail` tienen `category: PublicationCategory | null`; ambos clientes validan `category` como `null` o `{ id, name }` con cadenas no vacías y rechazan `category` ausente o inválida con el mensaje de forma inválida existente; las pruebas de ambos clientes cubren categoría objeto, `null`, ausente e inválida sin alterar URL, paginación, credenciales, 404 y abortos; todos los fixtures existentes de `Publication` y `PublicationDetail` se actualizan con `category` para que el typecheck pase.

## Agrupación y grupos colapsables

- [x] **T2. Crear la utilidad pura `groupProductsByCategory` con pruebas.**
  **Depende de:** T1.
  **Cubre:** RF-3, RF-5, RF-6, RF-8, RF-9, RF-10, RF-24.
  **Done when:** `shared/components/CatalogResults/group-products-by-category/group-products-by-category.ts` exporta `ProductCategoryGroup` y `groupProductsByCategory(products)`; agrupa por `category.id`, envía `category: null` al grupo con clave `'uncategorized'` y nombre `CATALOG_RESULTS_COPY.uncategorizedGroup` («Sin categoria»), conserva el orden de entrada dentro de cada grupo, no crea grupos vacíos, ordena por nombre con `localeCompare('es', { sensitivity: 'base' })` y deja el grupo sin categoría al final; no muta la entrada; las pruebas cubren orden alfabético ignorando mayúsculas, orden interno, todos sin categoría, todos categorizados, mixtos y ausencia de grupos vacíos.

- [x] **T3. Agregar la copia «Sin categoria» e implementar `ProductCategoryGroups` con secciones colapsables.**
  **Depende de:** T2.
  **Cubre:** RF-6, RF-7, RF-12, RF-21, RF-22, RF-23, RF-24.
  **Done when:** `CatalogResults/constants.ts` incluye `uncategorizedGroup: 'Sin categoria'`; `ProductCategoryGroups` recibe `{ groups, size, from }` y renderiza una `<section aria-labelledby>` por grupo con un `<h2><button>` que usa `useId`, `aria-expanded`, `aria-controls`, área mínima de 44 px, foco visible e icono `ChevronDown` `aria-hidden`; todas las secciones inician abiertas; el toggle cambia solo la clave del grupo tocado y el panel usa `hidden` conservando los productos; cada panel renderiza `ProductGrid` con `from` y `size`; las tarjetas no muestran la categoría; las pruebas cubren apertura por defecto, colapso/expansión independiente, textos de encabezado, tarjetas sin categoría y enlace de tarjeta de tienda.

## Catálogo

- [x] **T4. Integrar la agrupación en `CatalogResults` solo para el catálogo de tienda.**
  **Depende de:** T3.
  **Cubre:** RF-1, RF-2, RF-3, RF-4, RF-7, RF-8, RF-9, RF-10, RF-11, RF-12, RF-13, RF-21, RF-22, RF-24.
  **Done when:** `CatalogResults` conserva lectura de URL, canonicalización, `usePublications`, `CatalogToolbar` y `totalPages`; cuando `content.kind === 'grid'` y `sellerAccountId` está definido y no vacío, deriva los grupos con `groupProductsByCategory(content.products)` y renderiza `ProductCategoryGroups`; sin `sellerAccountId` renderiza `ProductGrid` plano; en `loading`, `error` y `empty` no se renderizan grupos; la búsqueda en tienda sigue agrupando con `name`; las pruebas cubren con/sin `sellerAccountId`, búsqueda, estados sin grupos, paginación y cambio de tamaño sin alteraciones, total de páginas de la API y propagación de `from`.

- [x] **T5. Actualizar las pruebas de `Storefront` como regresión del catálogo general sin agrupación.**
  **Depende de:** T4.
  **Cubre:** RF-2, RF-13, RF-21.
  **Done when:** `Storefront.test.tsx` usa productos categorizados y verifica que no aparecen encabezados de grupo ni botones colapsables, que la grilla sigue plana con las tarjetas existentes y que se conservan búsqueda, paginación, cambio de tamaño y estados de carga/error/vacío sin regresiones.

## Pill de categoría en detalle

- [x] **T6. Crear `PublicationCategoryPill` con pruebas.**
  **Depende de:** T1.
  **Cubre:** RF-14, RF-15, RF-16, RF-17, RF-18, RF-20, RF-25.
  **Done when:** `shared/components/PublicationDetailContent/PublicationCategoryPill/PublicationCategoryPill.tsx` recibe `{ category: PublicationCategory | null }`; con `null` retorna `null`; con categoría renderiza un `<span>` con texto visible exactamente `category.name`, `aria-label` en español con la etiqueta de `PUBLICATION_DETAIL_COPY.categoryLabel` y clases Tailwind de pill con `max-w-full`, `min-w-0`, `whitespace-normal` y `break-words`; `PublicationDetailContent/constants.ts` define la etiqueta accesible; las pruebas cubren categoría con nombre normal y largo, etiqueta accesible y ausencia total con `null`.

- [x] **T7. Integrar la pill en `PublicationDetailContent` y actualizar pruebas de contenido y detalle global.**
  **Depende de:** T6.
  **Cubre:** RF-14, RF-15, RF-16, RF-17, RF-18, RF-20, RF-25.
  **Done when:** `PublicationDetailContent` renderiza `PublicationCategoryPill` inmediatamente después del `<h1>` del nombre y antes del `<p>` del precio sin alterar galería, precio, stock, descripción ni bloque de tienda; `PublicationDetailContent.test.tsx` verifica el orden en el DOM con categoría y la ausencia de la pill con `category: null`; `PublicationDetail.test.tsx` verifica la pill en el detalle global y su ausencia sin categoría; el resto de los datos del detalle permanece visible.

- [x] **T8. Actualizar las pruebas de `SellerShop` y `ShopPublicationDetail` para la categoría.**
  **Depende de:** T4, T7.
  **Cubre:** RF-1, RF-4, RF-11, RF-12, RF-14, RF-15, RF-16, RF-17, RF-18, RF-20, RF-25.
  **Done when:** `SellerShop.test.tsx` verifica que el éxito de tienda agrupa productos por categoría, que la búsqueda en tienda mantiene la agrupación, que no hay grupos en loading/error/vacío y que «Sin categoria» aparece solo cuando corresponde; `ShopPublicationDetail.test.tsx` verifica que la pill aparece con el mismo texto y apariencia que en el detalle global cuando hay categoría y no aparece cuando `category: null`, conservando la validación de pertenencia y el tema de tienda.

## Integración y cierre

- [x] **T9. Agregar integración de catálogo agrupado, paginación y navegación a detalle.**
  **Depende de:** T5, T8.
  **Cubre:** RF-1, RF-3, RF-4, RF-11, RF-12, RF-14, RF-15, RF-17, RF-24, RF-25.
  **Done when:** `SellerShop.integration.test.tsx` recorre catálogo de tienda agrupado → tarjeta → detalle anidado con pill; verifica que al cambiar de página la agrupación solo contiene productos de la nueva página y conserva `name`/`size`; verifica que la búsqueda dentro de la tienda agrupa de forma consistente; verifica que las categorías se ordenan ignorando mayúsculas y «Sin categoria» queda al final; confirma que navegar a `/` no muestra grupos y que no hay recarga completa.

- [ ] **T10. Revisar accesibilidad, responsive y limpieza del corte completo.**
  **Depende de:** T9.
  **Cubre:** Requisitos no funcionales y RF-6, RF-7, RF-13, RF-16, RF-17, RF-20, RF-21, RF-22, RF-23, RF-24, RF-25.
  **Done when:** los grupos usan HTML semántico con `aria-expanded`/`aria-controls`, operación por Enter/Espacio y foco visible; el control de grupo tiene área de al menos 44 px; la pill tiene etiqueta accesible y no desborda desde 320 px; los nombres largos de categoría se ajustan en encabezados y pill; se validaron 320 px, tablet y escritorio sin scroll horizontal; `document.title` y favicon no cambian; se aplicó `/clean-code-guard` y no quedan estilos específicos en `src/styles.css` ni dependencias nuevas.

- [x] **T11. Ejecutar la verificación completa del repositorio.**
  **Depende de:** T10.
  **Cubre:** RF-1 a RF-25.
  **Done when:** `npm run lint` pasa sin warnings; `npm test` pasa con typecheck y build de producción; `npm run coverage` y `npm run coverage:check` alcanzan el mínimo de 90 % de líneas; `npm run build` compila; `npm run verify` finaliza correctamente.
