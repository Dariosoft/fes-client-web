# Tasks 007 — URLs amigables en el storefront

Desglose incremental de `specs/007-friendly-publication-urls/plan.md`. Cada tarea está pensada para 20–30 minutos e incluye sus pruebas. No se modifican manifiestos ni dependencias. Completar en el orden de dependencias.

## Utilidad de URLs

- [x] **T1. Crear la utilidad `storefront-urls` con pruebas.**
  **Depende de:** nada.
  **Cubre:** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-10, RF-21, RF-22, RF-23, RF-24, RF-27, RF-28, RF-30, RF-31.
  **Done when:** `src/app/shared/lib/storefront-urls/storefront-urls.ts` exporta `ShopIdentity`, `ProductIdentity`, `isUuidIdentifier`, `buildShopSlug`, `buildProductRef`, `buildShopPath`, `buildShopPublicationPath`, `buildPublicationPath`, `isCanonicalShopSlug`, `isCanonicalProductRef` y `replaceShopSlugInPath`; el regex UUID `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` se compila una sola vez a nivel de módulo sin distinguir mayúsculas; los paths codifican cada segmento con `encodeURIComponent`; `isCanonicalProductRef` acepta `{slug}-{publicId}` vigente y `{publicId}`; `replaceShopSlugInPath` reemplaza solo el segundo segmento de `/shop/{segmento}/...` sin tocar paths fuera de `/shop/`; `storefront-urls.test.ts` cubre UUID mayúsculas/minúsculas, formato inválido, slug+publicId, publicId simple, cadenas vacías, paths codificados, canonicalidad exacta y reemplazo preservando sufijo y barras.

## Contratos de cuenta

- [x] **T2. Ampliar `PublicShop` y su validación compartida con `sellerAccountId`, `slug` y `publicId`.**
  **Depende de:** nada.
  **Cubre:** RF-12, RF-15, RF-16, RF-34, RF-35.
  **Done when:** `src/app/shared/api/account/types.ts` agrega `sellerAccountId: string`, `slug: string` y `publicId: string` a `PublicShop` conservando todos los campos visuales; `src/app/shared/api/account/validators.ts` concentra `toPublicShop`/`isPublicShop` y exige los tres campos como cadenas no vacías además de la validación existente de `name`, `description`, cinco colores `#RRGGBB` y `logo`; una forma inválida lanza `Shop response shape is invalid`; `validators.test.ts` cubre campos nuevos válidos, ausentes, vacíos y de tipo incorrecto; todos los fixtures y mocks existentes de `PublicShop` se actualizan con los tres campos para que el typecheck pase.

- [x] **T3. Crear `getPublicShopBySlug` con pruebas.**
  **Depende de:** T2.
  **Cubre:** RF-12, RF-16, RF-30, RF-32, RF-34, RF-35.
  **Done when:** `src/app/shared/api/account/constants.ts` incluye `ACCOUNT_PATHS.publicShop`; `src/app/shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug.ts` recibe `{ shopSlug, signal? }`, arma `${getApiBaseUrl()}${ACCOUNT_PATHS.publicShop}/${encodeURIComponent(shopSlug)}`, envía `Accept: application/json` y `credentials: 'omit'`, mapea `404` y `400` a `null`, lanza `Error` con el estado para otro `!response.ok`, valida con el parser compartido, lanza `Shop response shape is invalid` ante forma inválida y deja propagar `AbortError`; `get-public-shop-by-slug.test.ts` cubre URL codificada, 200 válido, 404/400, 5xx, JSON inválido, campos faltantes/inválidos y aborto.

- [x] **T4. Crear `getPublicShopByAccount` con pruebas.**
  **Depende de:** T2.
  **Cubre:** RF-15, RF-16, RF-35.
  **Done when:** `src/app/shared/api/account/constants.ts` incluye `ACCOUNT_PATHS.publicShopByAccount`; `src/app/shared/api/account/get-public-shop-by-account/get-public-shop-by-account.ts` recibe `{ sellerAccountId, signal? }`, arma `${getApiBaseUrl()}${ACCOUNT_PATHS.publicShopByAccount}/${encodeURIComponent(sellerAccountId)}`, envía `Accept: application/json` y `credentials: 'omit'`, mapea `404` y `400` a `null`, lanza `Error` con el estado para otro `!response.ok`, reutiliza el parser de `PublicShop` y deja propagar `AbortError`; `get-public-shop-by-account.test.ts` cubre URL codificada, 200 válido, 404/400, 5xx, JSON inválido, forma inválida y aborto.

## Contratos de catálogo

- [x] **T5. Agregar `slug` y `publicId` a los DTO y clientes de catálogo.**
  **Depende de:** nada.
  **Cubre:** RF-4, RF-5, RF-13, RF-14, RF-17, RF-31, RF-33, RF-34, RF-35.
  **Done when:** `src/app/shared/api/catalog/types.ts` agrega `slug: string` y `publicId: string` a `Publication` y `PublicationDetail`; `catalog/validators.ts` exige ambos como cadenas no vacías en detalle e items; `getPublication` recibe `{ productRef, signal? }` y arma `${getApiBaseUrl()}${CATALOG_PATHS.publication}/${encodeURIComponent(productRef)}` conservando `404 → null`, `Accept: application/json`, `credentials: 'omit'`, errores y abortos; `getPublications` conserva la query `sellerAccountId/name/page/size` y valida `slug`/`publicId` en cada item; ambas pruebas cubren path codificado, campos válidos/faltantes/inválidos, `404 → null`, errores existentes y aborto; todos los fixtures de `Publication` y `PublicationDetail` se actualizan con `slug` y `publicId`.

## Navegación y enlaces canónicos

- [x] **T6. Migrar `catalog-location` de `sellerAccountId` a `shopSlug`.**
  **Depende de:** T1.
  **Cubre:** RF-9, RF-11, RF-29.
  **Done when:** `src/app/shared/lib/catalog-location/catalog-location.ts` define `CatalogLocation = CatalogSearchQuery & { shopSlug: string | null }`; `buildCatalogHref` usa `/` con `shopSlug: null` y `buildShopPath(shopSlug)` cuando existe; `readCatalogReturnState` valida `{ from: { shopSlug, name, page, size } }` con `shopSlug` como `null` o cadena no vacía y conserva las validaciones actuales de `name`, `page` y `size`; `resolveBackHref(from, currentShopSlug)` conserva `name`, `page` y `size` si `from` existe y usa página 1, tamaño por defecto y sin término si no existe; `catalog-location.test.ts` cubre href global/tienda, `from` válido/inválido y retorno por defecto a la tienda actual; todos los fixtures que usaban `sellerAccountId` en `CatalogLocation` se actualizan a `shopSlug`.

- [x] **T7. Armar enlaces canónicos en `ProductCard`.**
  **Depende de:** T1, T5, T6.
  **Cubre:** RF-6, RF-7, RF-11, RF-29, RF-36, RF-37.
  **Done when:** `src/app/shared/components/CatalogResults/ProductCard/ProductCard.tsx` calcula `productRef = buildProductRef(product)`, usa `buildShopPublicationPath(from.shopSlug, productRef)` cuando `from.shopSlug !== null` y `buildPublicationPath(productRef)` cuando es `null`; conserva `state={{ from }}`, `aria-label`, activación con Enter/Espacio, foco visible y área de 44 px; `ProductCard.test.tsx` verifica enlace global `/publication/{slug}-{publicId}`, enlace de tienda `/shop/{shopSlug}/publication/{slug}-{publicId}`, `from` con `shopSlug` y accesibilidad.

- [x] **T8. Propagar `shopSlug` en `CatalogResults`, `ProductGrid` y `ProductCategoryGroups`.**
  **Depende de:** T6, T7.
  **Cubre:** RF-6, RF-7, RF-11, RF-13, RF-36, RF-37.
  **Done when:** `CatalogResults` recibe `{ sellerAccountId?, shopSlug?, emptyCatalog }`; pasa a `ProductCard` y grupos `from = { shopSlug: shopSlug ?? null, name, page, size }`; `usePublications` sigue recibiendo `sellerAccountId` sin cambios; paginación, búsqueda, canonicalización de página, agrupación por categoría y estados se conservan; `ProductGrid` y `ProductCategoryGroups` transportan el nuevo `CatalogLocation` sin cambiar su contrato visual; las pruebas de `CatalogResults`, `ProductGrid` y `ProductCategoryGroups` cubren propagación de `shopSlug`, búsqueda, paginación, estados y enlaces global/tienda.

- [x] **T9. Actualizar `PublicationDetailContent` y `PublicationShop` al enlace canónico de tienda.**
  **Depende de:** T1, T2.
  **Cubre:** RF-8, RF-16, RF-36.
  **Done when:** `PublicationDetailContent` deja de pasar `sellerAccountId` a `PublicationShop`; `PublicationShop` recibe `{ shop: PublicShop | null }`, con `shop !== null` arma `shopPath = buildShopPath(buildShopSlug(shop))` y renderiza el mismo `<Link>` con nombre accesible «Ver tienda <nombre>», foco visible y área de 44 px, y con `shop === null` retorna `null`; `PublicationDetailContent.test.tsx` y `PublicationShop.test.tsx` cubren enlace canónico `/shop/{slug}-{publicId}`, ausencia de render sin tienda y conservación de contenido y categoría.

- [x] **T10. Adaptar `ProductSearch` a `shopSlug` y `productRef`.**
  **Depende de:** T1.
  **Cubre:** RF-10, RF-11, RF-36.
  **Done when:** `ProductSearch` usa `SHOP_DETAIL_PATH = '/shop/:shopSlug/publication/:productRef'` y `SHOP_PATH = '/shop/:shopSlug'`; `readShopSlug(pathname)` devuelve el `shopSlug` de la ruta de tienda o `null` fuera de ella; la casilla «Solo tienda» aparece solo con `shopSlug` y conserva su comportamiento; con la casilla marcada navega a `buildShopPath(shopSlug)` con `buildCatalogSearchParams({ name: term, page: 1, size })` y fuera de tienda o desmarcada navega a `/` con los mismos parámetros; `ProductSearch.test.tsx` cubre detección de ambas rutas, casilla visible y marcada, envío a tienda, envío global, término vacío y límite de 100.

## Resolución de tienda y detalle

- [x] **T11. Implementar `useShop` sobre `shopSlug` con guardia UUID.**
  **Depende de:** T1, T2, T3.
  **Cubre:** RF-12, RF-30, RF-32, RF-34, RF-35.
  **Done when:** `src/app/views/ShopScope/hooks/use-shop/use-shop.ts` expone `useShop(shopSlug)` con `{ state, retry }`; devuelve `not-found` sin `fetch` si `shopSlug` es `undefined`, vacío o `isUuidIdentifier(shopSlug)`; llama `getPublicShopBySlug({ shopSlug, signal })`; mapea `null → not-found`, rechazo no abortado → `error` e ignora abortos; usa clave de solicitud por `shopSlug` e intento; `retry` incrementa el intento y vuelve a `loading`; el cleanup aborta al cambiar de slug o desmontar; sin polling; `use-shop.test.tsx` cubre slug válido, UUID sin `fetch`, `404`, `error`, reintento, aborto y cambio de slug.

- [x] **T12. Implementar `ShopScope` con resolución, redirección canónica y fallback a `/`.**
  **Depende de:** T1, T11.
  **Cubre:** RF-1, RF-12, RF-21, RF-22, RF-25, RF-29, RF-30, RF-32, RF-34, RF-36, RF-38.
  **Done when:** `src/app/views/ShopScope/ShopScope.tsx` lee `shopSlug` con `useParams<{ shopSlug: string }>()` y llama `useShop(shopSlug)`; con `not-found` (UUID, `404` o `400`) renderiza `<Navigate to="/" replace />`; con `success` y `shopSlug` distinto de `buildShopSlug(state.shop)` renderiza `<Navigate to={{ pathname: replaceShopSlugInPath(location.pathname, canonicalShopSlug), search: location.search, hash: location.hash }} replace state={location.state} />`; con slug canónico conserva `themeEnabled`, publicación de `ShopChrome`, cleanup del tema y `<Outlet>` con `{ state, retry, setThemeEnabled }`; el reinicio de `themeEnabled` ocurre por cambio de `shopSlug`; no muestra contenido del slug incorrecto, no cambia `document.title` ni el favicon; `ShopScope.test.tsx` y `ShopScope.integration.test.tsx` cubren resolución, redirección canónica de catálogo y detalle anidado conservando path hijo/query/state, sin redirección si es canónico, UUID/404 → `/`, tema y limpieza.

- [x] **T13. Pasar `sellerAccountId` y `shopSlug` resueltos de `SellerShop` a `CatalogResults`.**
  **Depende de:** T8, T12.
  **Cubre:** RF-7, RF-13, RF-16, RF-34, RF-35, RF-36.
  **Done when:** `SellerShop` consume `ShopOutletContext`; en `success` pasa a `CatalogResults` `sellerAccountId={state.shop.sellerAccountId}` y `shopSlug={buildShopSlug(state.shop)}`; conserva `ShopStatus` para loading/error, `ShopDescription` al pie y el lenguaje visual actual; no usa el `shopSlug` recibido en la URL para armar enlaces; `SellerShop.test.tsx` y `SellerShop.integration.test.tsx` verifican filtro resuelto, enlaces anidados canónicos, búsqueda, paginación, agrupación, descripción y estados.

- [x] **T14. Implementar `usePublicationDetail` sobre `productRef` con guardia UUID y tienda por cuenta.**
  **Depende de:** T1, T4, T5.
  **Cubre:** RF-14, RF-15, RF-31, RF-33, RF-34, RF-35.
  **Done when:** `src/app/views/PublicationDetail/hooks/use-publication-detail/use-publication-detail.ts` expone `usePublicationDetail(productRef, { withShop = true })` con `{ state, retry }`; devuelve `not-found` sin `fetch` si `productRef` es `undefined`, vacío o `isUuidIdentifier(productRef)`; llama `getPublication({ productRef, signal })`; mapea `null → not-found`, rechazo no abortado → `error` e ignora abortos; con publicación y `withShop: true` dispara `getPublicShopByAccount({ sellerAccountId, signal })` en efecto separado con su propio `AbortController`; una tienda `null`, rechazada o abortada deja `shop: null` sin afectar el estado `success`; `retry` incrementa el intento y vuelve a `loading`; cada lectura usa clave por `productRef`, intento y `sellerAccountId` para tienda; aborta ambas lecturas al cambiar o desmontar; `use-publication-detail.test.tsx` cubre `productRef` válido, UUID sin `fetch`, `404`, `error`, reintento, tienda por cuenta, tienda tolerante a fallos, cambio de `productRef`, abortos y `withShop: false`.

- [x] **T15. Implementar el detalle global `PublicationDetail` con redirección canónica.**
  **Depende de:** T1, T6, T9, T14.
  **Cubre:** RF-3, RF-4, RF-5, RF-14, RF-15, RF-17, RF-23, RF-27, RF-28, RF-29, RF-31, RF-33, RF-34, RF-35, RF-38, RF-39.
  **Done when:** `PublicationDetail` lee `productRef` con `useParams<{ productRef: string }>()`, llama `usePublicationDetail(productRef)`, calcula `from = readCatalogReturnState(location.state)` y `backHref = resolveBackHref(from, null)`; con `success` e `isCanonicalProductRef(productRef, state.publication) === false` renderiza `<Navigate to={{ pathname: buildPublicationPath(buildProductRef(state.publication)), search: location.search, hash: location.hash }} replace state={location.state} />`; un `productRef` igual a `publicId` muestra el detalle sin redirigir; conserva estados `loading`, `not-found`, `error`, `success`, acción «Volver al catálogo» y ausencia de contenido parcial; no toca `document.title`; `PublicationDetail.test.tsx` y `PublicationDetail.integration.test.tsx` cubren params, redirección `replace` con `state`, `{publicId}` sin redirección, UUID sin `fetch`, tienda por cuenta, bloque de tienda canónico y retorno al catálogo.

- [x] **T16. Implementar `ShopPublicationDetail` con pertenencia y redirección canónica anidada.**
  **Depende de:** T1, T6, T9, T12, T14.
  **Cubre:** RF-2, RF-4, RF-5, RF-9, RF-14, RF-17, RF-18, RF-19, RF-20, RF-24, RF-27, RF-28, RF-29, RF-31, RF-33, RF-34, RF-35, RF-36, RF-38, RF-39.
  **Done when:** `ShopPublicationDetail` lee `{ shopSlug, productRef }` de `useParams`, consume `shopState`, `retryShop` y `setThemeEnabled` de `ShopOutletContext` y llama `usePublicationDetail(productRef, { withShop: false })`; calcula `isMismatch` comparando `publication.sellerAccountId` con `shop.sellerAccountId` y, si es verdadero, muestra publicación no encontrada y desactiva el tema con `setThemeEnabled(false)`; con tienda en `error` mantiene el detalle operativo sin bloque de tienda y con tienda en carga conserva el estado de carga; calcula `canonicalShopSlug` y `backHref = resolveBackHref(from, canonicalShopSlug)`; con `success` sin `isMismatch` e `isCanonicalProductRef(productRef, state.publication) === false` renderiza `<Navigate to={{ pathname: buildShopPublicationPath(canonicalShopSlug, buildProductRef(state.publication)), search: location.search, hash: location.hash }} replace state={location.state} />`; `{publicId}` no redirige; UUID cae en `not-found` sin `fetch`; conserva «Volver al catálogo» en todos los estados y no toca `document.title`; `ShopPublicationDetail.test.tsx` cubre params, redirección por slug anterior, pertenencia, otro vendedor sin tema, UUID, retorno canónico y tienda en error.

## Rutas, limpieza e integración

- [x] **T17. Actualizar `src/app/routes.tsx` con las rutas canónicas.**
  **Depende de:** T12, T13, T15, T16.
  **Cubre:** RF-1, RF-2, RF-3, RF-39.
  **Done when:** `createBrowserRouter` bajo `Layout` declara `index: true` con `Storefront`, `publication/:productRef` con `PublicationDetail` y `shop/:shopSlug` con `ShopScope` y hijas `index` (`SellerShop`) y `publication/:productRef` (`ShopPublicationDetail`); las rutas antiguas con UUID caen en `:shopSlug` o `:productRef` y las tratan las guardias existentes; las pruebas de router y fixtures de rutas se actualizan a los nuevos params; abrir y recargar las rutas funciona sin sesión.

- [x] **T18. Eliminar `get-public-shop` y actualizar imports, mocks y fixtures restantes.**
  **Depende de:** T12, T14, T17.
  **Cubre:** RF-12, RF-15, RF-16.
  **Done when:** `src/app/shared/api/account/get-public-shop/` se elimina; no quedan imports, mocks ni exports del cliente anterior; todos los tests y fixtures de `PublicShop`, `Publication`, `PublicationDetail`, `CatalogLocation` y vistas usan los nuevos campos y params; `npm run lint` y el typecheck no reportan referencias huérfanas.

- [x] **T19. Agregar integración de enlaces canónicos y redirecciones de slug anterior.**
  **Depende de:** T17, T18.
  **Cubre:** RF-6, RF-7, RF-8, RF-9, RF-10, RF-11, RF-21, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27, RF-28, RF-29.
  **Done when:** las pruebas de integración con router recorren `/shop/{slug}-{publicId}` y `/shop/{slug}-{publicId}/publication/{slugProducto}-{publicIdProducto}` y `/publication/{slugProducto}-{publicIdProducto}`; las tarjetas globales y de tienda, el bloque de tienda, el buscador y «Volver al catálogo» usan las rutas canónicas; un slug anterior de tienda en catálogo y detalle anidado redirige con `replace` conservando path hijo, `search`, `hash`, `state` y retorno; un slug anterior de producto en detalle global y anidado redirige con `replace` conservando `search`, `hash` y `state`; `{publicId}` sin slug muestra el detalle sin redirigir; un slug vigente no redirige; no se agrega entrada al historial ni se recarga el documento.

- [x] **T20. Agregar integración de guardia UUID, pertenencia y estados.**
  **Depende de:** T19.
  **Cubre:** RF-18, RF-19, RF-20, RF-30, RF-31, RF-32, RF-33, RF-34, RF-35, RF-36, RF-37, RF-38, RF-39.
  **Done when:** las pruebas de integración verifican que un `shopSlug` UUID redirige a `/` sin consultar `/accounts/shops/{shopSlug}`; un `productRef` UUID en detalle global o anidado muestra «Publicación no encontrada» sin consultar `/catalog/publication/{productRef}`; una tienda `404`/`400` redirige a `/`; una publicación `404` muestra no encontrada en su contexto; una publicación de otro vendedor en detalle anidado muestra no encontrada y no aplica el tema de la tienda; se conservan carga, error y reintento de tienda y detalle; el catálogo global sigue sin tema, sin filtro de vendedor y sin agrupación; `document.title`, favicon, búsqueda, paginación, tamaño de página, tema, logo y descripción no cambian.

- [ ] **T21. Revisar accesibilidad, responsive y limpieza del corte.**
  **Depende de:** T20.
  **Cubre:** Requisitos no funcionales y RF-29, RF-34, RF-35, RF-36, RF-37, RF-38, RF-39.
  **Done when:** los enlaces y controles conservan nombres accesibles, HTML semántico, foco visible, áreas de al menos 44 px y activación por teclado; las redirecciones usan `replace` sin recargar; se validaron 320 px, tablet y escritorio sin scroll horizontal; los estados mantienen `role="status"`/`role="alert"` y textos en español; no se modifican `src/styles.css`, tokens, `document.title` ni favicon; se aplicó `/clean-code-guard` y no hay comentarios `eslint-disable` sin causa justificada ni dependencias nuevas.

- [x] **T22. Ejecutar la verificación completa del repositorio.**
  **Depende de:** T21.
  **Cubre:** RF-1 a RF-39.
  **Done when:** `npm run lint` pasa sin warnings; `npm test` pasa con typecheck y build de producción; `npm run coverage` y `npm run coverage:check` alcanzan el mínimo de 90 % de líneas; `npm run build` compila; `npm run verify` finaliza correctamente.
