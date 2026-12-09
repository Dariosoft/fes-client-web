# Tasks 004 — Página pública de la tienda del vendedor

Desglose incremental de `specs/004-seller-shop-page/plan.md`. Cada tarea está pensada para 20–30 minutos e incluye sus pruebas. No se modifican manifiestos ni dependencias. Completar en el orden de dependencias.

## Base compartida

- [x] **T1. Promover `readCatalogSearch` a `src/app/shared/lib/catalog-location/`.**
  **Depende de:** nada.
  **Cubre:** RF-17, RF-18, RF-19, RF-20, RF-32, RF-33.
  **Done when:** `read-catalog-search.ts` y su test viven en `shared/lib/catalog-location/`; `Storefront` ya no importa la copia privada; el comportamiento de defaults, `page`/`size` inválidos, `shouldCanonicalizeSearch` y normalización de `name` queda cubierto por tests y no cambia.

- [x] **T2. Extender `getPublications` con `sellerAccountId` opcional.**
  **Depende de:** nada.
  **Cubre:** RF-4, RF-8, RF-14, RF-15, RF-17.
  **Done when:** `GetPublicationsInput` acepta `sellerAccountId?`; `CATALOG_QUERY_PARAMS.sellerAccountId` es `sellerAccountId`; el parámetro se envía solo cuando está definido y no vacío; `name` se omite si es vacío; `page` y `size` siempre se envían; los tests cubren con/sin `sellerAccountId`, URL, 200, 5xx, JSON inválido y aborto.

- [x] **T3. Ajustar `getPublicShop` para `404` y `400` como tienda inexistente.**
  **Depende de:** nada.
  **Cubre:** RF-27, RF-28, RF-35.
  **Done when:** `getPublicShop` devuelve `null` en `404` y en `400`; lanza `Error` en red, `5xx`, JSON inválido o forma inválida; propaga `AbortError`; la URL usa el `sellerAccountId` codificado y `credentials: 'omit'`; los tests cubren todos los casos.

## Componente compartido de grilla

- [x] **T4. Mover `ProductCard` y `ProductGrid` a `shared/components/CatalogResults/`.**
  **Depende de:** nada.
  **Cubre:** RF-9, RF-19.
  **Done when:** implementación y tests viven en `shared/components/CatalogResults/`; no importan nada de `views/Storefront`; `ProductCard` conserva imagen, nombre, precio, moneda, marcador sin imagen, enlace a `/publication/:id` con `state={{ from }}`, activación por Espacio y `aria-label` «Ver <nombre>»; `ProductGrid` propaga `from` y `size`.

- [x] **T5. Mover `ProductGridPagination`, `ProductPageSize` y `CatalogToolbar` a `shared/components/CatalogResults/`.**
  **Depende de:** T4.
  **Cubre:** RF-10, RF-19, RF-20, RF-34.
  **Done when:** implementación y tests viven en el componente compartido; `ProductPageSize` usa `CATALOG_PAGE_SIZE_OPTIONS` sin crear una lista propia; `CatalogToolbar` conserva el comportamiento de paginación y selector de tamaño; no quedan imports privados desde `Storefront`.

- [x] **T6. Mover `ProductGridStatus` y separar copia genérica de `emptyCatalog`.**
  **Depende de:** T5.
  **Cubre:** RF-22, RF-23, RF-24, RF-25, RF-26.
  **Done when:** `ProductGridStatus` acepta `emptyCatalog: { title, hint }`; usa `buildEmptySearchMessage` cuando hay `searchTerm`; loading usa `role="status"`, error usa `role="alert"` con reintento; las copias genéricas quedan en `CatalogResults/constants.ts`; los tests cubren loading, error, vacío de catálogo y vacío de búsqueda.

- [x] **T7. Mover `usePublications` a `shared/components/CatalogResults/hooks/use-publications/` y agregar `sellerAccountId`.**
  **Depende de:** T2.
  **Cubre:** RF-14, RF-19, RF-20, RF-22, RF-25, RF-26.
  **Done when:** el hook recibe `{ sellerAccountId, name, page, size }`; la clave de solicitud incluye vendedor, búsqueda, página, tamaño e intento; `retry` vuelve a consultar; aborta al cambiar de parámetros y al desmontar; ignora respuestas viejas; los tests cubren éxito, error, reintento y cambios de cada parámetro.

- [x] **T8. Implementar `CatalogResults` con lectura de URL, canonicalización y composición.**
  **Depende de:** T1, T4, T5, T6, T7.
  **Cubre:** RF-8, RF-9, RF-10, RF-17, RF-18, RF-19, RF-20, RF-22, RF-23, RF-24, RF-25, RF-26, RF-33, RF-34.
  **Done when:** `CatalogResults` recibe `{ sellerAccountId?, emptyCatalog }`; lee `name/page/size` con `readCatalogSearch`; pasa `sellerAccountId` a `usePublications`; corrige `page`/`size` inválidos a página 1 con `replace`; compone `CatalogToolbar`, `ProductGridStatus` y `ProductGrid`; `handleSelectPage` conserva `name` y `size`; `handleSelectSize` fija `page: 1` y conserva `name`; los tests cubren loading, error, vacíos, grilla, paginación, cambio de tamaño, `page` inválida y `sellerAccountId` propagado.

- [x] **T9. Migrar `Storefront` a `CatalogResults` y actualizar sus pruebas.**
  **Depende de:** T1, T8.
  **Cubre:** RF-8, RF-9, RF-10, RF-17, RF-18, RF-19, RF-20, RF-22, RF-23, RF-24, RF-25, RF-26, RF-33, RF-34.
  **Done when:** `Storefront` renderiza la sección con `aria-label` y usa `CatalogResults` sin `sellerAccountId`; su `constants.ts` conserva solo la etiqueta y la copia del estado vacío del catálogo; `Storefront.test.tsx` sigue cubriendo grilla, búsqueda, paginación, estados y navegación sin regresiones.

## Header

- [x] **T10. Agregar `LayoutOutletContext` y la marca de tienda en `Layout`.**
  **Depende de:** nada.
  **Cubre:** RF-5, RF-6, RF-8, RF-29, RF-31.
  **Done when:** `shared/config/shop-chrome.ts` exporta `LayoutOutletContext` con `setShopName`; `Layout` mantiene `shopName` y pasa `{ setShopName }` por `Outlet context` con referencia estable; la marca muestra `shopName ?? 'Friendly E-Shop'` con `truncate` y `min-w-0`; `document.title` no se modifica; `AccountSession` y `ProductSearch` siguen montados; los tests cubren marca por defecto y marca con nombre.

- [x] **T11. Hacer `ProductSearch` consciente de la ruta de tienda, con casilla y navegación por alcance.**
  **Depende de:** T1.
  **Cubre:** RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17, RF-18, RF-32, RF-37.
  **Done when:** detecta `/shop/:sellerAccountId` con `matchPath`; la casilla «Buscar dentro de esta tienda» solo existe en esa ruta, se inicializa marcada y se resetea al cambiar de tienda; el envío con casilla marcada navega a `/shop/:id` con `name/page/size`; el envío desmarcado navega a `/` con `name/page/size`; Enter y lupa disparan el mismo submit; término vacío no agrega `name`; el límite de 100 se respeta; los tests cubren todos los casos y el layout apilado.

## Tienda

- [x] **T12. Implementar y probar `useShop`.**
  **Depende de:** T3.
  **Cubre:** RF-4, RF-5, RF-7, RF-21, RF-27, RF-28, RF-35, RF-36.
  **Done when:** expone `state` (`loading`, `success`, `not-found`, `error`) y `retry`; `sellerAccountId` ausente o vacío produce `not-found` sin `fetch`; `null` produce `not-found`; un rechazo no abortado produce `error`; el éxito conserva `name` y `description`; `retry` vuelve a leer; aborta al cambiar de tienda y al desmontar; ignora respuestas viejas; los tests cubren todos los casos.

- [x] **T13. Implementar y probar `ShopStatus`.**
  **Depende de:** T6.
  **Cubre:** RF-21, RF-35, RF-36.
  **Done when:** `loading` usa `role="status"`, `aria-live="polite"` y «Cargando tienda…» con esqueletos; `error` usa `role="alert"`, mensaje en español y botón «Reintentar» de al menos 44 px que invoca `retry`; conserva el lenguaje visual de `ProductGridStatus`; los tests cubren ambos estados y el reintento por teclado.

- [x] **T14. Crear `SellerShop` con estados, marca y grilla.**
  **Depende de:** T8, T10, T12, T13.
  **Cubre:** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-21, RF-22, RF-27, RF-28, RF-30, RF-31, RF-35, RF-36.
  **Done when:** lee `sellerAccountId` de `useParams`; usa `useShop` y `useOutletContext`; sincroniza `shopName` con cleanup; `not-found` renderiza `<Navigate to="/" replace />`; `loading`/`error` renderizan `ShopStatus`; `success` monta `CatalogResults` con `sellerAccountId` y la copia vacía de la tienda; no renderiza `description`; no cambia `document.title`; los tests cubren los cuatro estados.

- [x] **T15. Registrar la ruta `shop/:sellerAccountId` bajo `Layout`.**
  **Depende de:** T14.
  **Cubre:** RF-2, RF-3, RF-30.
  **Done when:** `routes.tsx` monta `SellerShop` en `shop/:sellerAccountId` como hija de `Layout`; abrir, recargar y compartir la URL reproduce la tienda; el header y `AccountSession` siguen visibles; no se exige sesión.

## Entrada y navegación

- [x] **T16. Convertir `PublicationShop` en enlace y pasarle `sellerAccountId`.**
  **Depende de:** T15.
  **Cubre:** RF-1, RF-2, RF-3.
  **Done when:** `PublicationShop` recibe `{ shop, sellerAccountId }`; con tienda renderiza un `<Link>` a `/shop/${encodeURIComponent(sellerAccountId)}` con nombre accesible «Ver tienda <nombre>», foco visible, hover consistente y área de 44 px; con `shop === null` no renderiza nada; `PublicationDetail` pasa `publication.sellerAccountId`; los tests cubren enlace, accesibilidad y ausencia.

## Pruebas de integración y regresión

- [x] **T17. Agregar integración de entrada, búsqueda y alcance.**
  **Depende de:** T11, T14, T16.
  **Cubre:** RF-1, RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17, RF-18, RF-23, RF-37.
  **Done when:** un test recorre detalle → bloque de tienda → `/shop/:id`; verifica marca, casilla marcada y grilla; otro test envía búsqueda con casilla marcada y permanece en la tienda con `name/page/size`; otro desmarca, busca y verifica navegación a `/` con `name/page/size`; se cubren término vacío, Enter, lupa y límite de 100; no hay recarga completa del documento.

- [x] **T18. Agregar integración de redirecciones y errores.**
  **Depende de:** T12, T14.
  **Cubre:** RF-21, RF-25, RF-26, RF-27, RF-28, RF-35, RF-36.
  **Done when:** un test verifica que `404`, `400` y vendedor sin tienda redirigen a `/`; otro verifica que un error de red o `5xx` de tienda mantiene `/shop/:id`, muestra `ShopStatus` de error y que «Reintentar» vuelve a leer; otro verifica que un error de publicaciones muestra `ProductGridStatus` con reintento; no se redirige en errores de lectura.

- [x] **T19. Agregar pruebas de marca, título y descripción.**
  **Depende de:** T10, T14.
  **Cubre:** RF-5, RF-6, RF-7, RF-31.
  **Done when:** un test confirma que la marca del header pasa a ser el nombre de la tienda en `/shop/:id`; otro confirma que `document.title` no cambia; otro confirma que la descripción no aparece en el documento; se confirma que `AccountSession` sigue presente y que solo cambió el texto de marca.

## Calidad y cierre

- [ ] **T20. Revisar accesibilidad y responsive del corte completo.**
  **Depende de:** T11, T14, T16, T17.
  **Cubre:** Requisitos no funcionales y RF-11, RF-12, RF-16, RF-29, RF-30, RF-31.
  **Done when:** hay HTML semántico; foco visible en casilla, lupa, bloque de tienda, selector de tamaño, paginación y reintento; la casilla y el bloque de tienda tienen área de al menos 44 px; la página se ve correctamente en 320 px, tablet y escritorio sin scroll horizontal; la marca larga no desborda; el header y `AccountSession` siguen operativos.

- [x] **T21. Ejecutar la verificación completa del repositorio.**
  **Depende de:** T20.
  **Cubre:** RF-1 a RF-37.
  **Done when:** `npm run lint` pasa sin warnings; `npm run coverage` y `npm run coverage:check` alcanzan el mínimo de 90 % de líneas; `npm run build` compila; `npm run verify` finaliza correctamente.
