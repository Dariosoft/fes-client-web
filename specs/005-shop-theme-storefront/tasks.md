# Tasks 005 — Tema, logo y contexto de tienda en el storefront

Desglose incremental de `specs/005-shop-theme-storefront/plan.md`. Cada tarea está pensada
para 20–30 minutos e incluye sus pruebas. No se modifican manifiestos ni dependencias.
Completar en el orden de dependencias.

## Contrato, tema y utilidades

- [x] **T1. Ampliar `PublicShop` y la validación de `getPublicShop`.**
  **Depende de:** nada.
  **Cubre:** RF-10, RF-47, RF-50.
  **Done when:** `PublicShop` incluye `headerBackground`, `headerBorder`, `primary`, `accent`, `componentBorder` y `logo`; `getPublicShop` valida nombre no vacío, descripción `string | null`, los cinco colores como `#RRGGBB` y logo `string | null`; `404`/`400` devuelven `null`; red, `5xx`, JSON o forma inválidos lanzan error; los abortos se propagan; los tests cubren 200 completo, logo `null`, 404/400, 5xx, hex inválido, forma inválida y aborto.

- [x] **T2. Crear la utilidad `shared/lib/shop-theme/`.**
  **Depende de:** T1.
  **Cubre:** RF-47, RF-48, RF-49, RF-50, RF-51.
  **Done when:** existen funciones puras `parseHexColor`, `relativeLuminance`, `contrastRatio`, `deriveReadableTextColor`, `selectBrandColor` y `buildShopThemeVariables`; el texto derivado siempre alcanza 4.5:1; `selectBrandColor` usa `primary` con contraste ≥ 4.5:1 y el texto derivado en caso contrario; las variables devueltas son `--color-header-bg`, `--color-header-border`, `--color-primary`, `--color-accent`, `--color-border`, `--color-brand`, `--color-on-header`, `--color-on-primary` y `--color-on-accent`; los tests cubren pares de contraste problemáticos y las dos ramas de marca.

- [x] **T3. Extender `CatalogLocation`, `buildCatalogHref`, `readCatalogReturnState` y `resolveBackHref`.**
  **Depende de:** nada.
  **Cubre:** RF-42, RF-43, RF-44, RF-45, RF-63.
  **Done when:** `CatalogLocation` incluye `sellerAccountId: string | null`; `buildCatalogHref` devuelve `/shop/:id` sin query cuando el alcance es tienda y los valores son por defecto, `/shop/:id?name&page&size` cuando hay valores que conservar y `/` o `/?...` en alcance global; `readCatalogReturnState` valida `sellerAccountId`; `resolveBackHref(from, sellerAccountId)` conserva el historial cuando `from` es válido y, sin historial, resuelve a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término; los tests cubren ambos alcances, valores inválidos y las dos ramas de `resolveBackHref`.

- [x] **T4. Definir `ShopChrome`, `LayoutOutletContext` y `ShopOutletContext` y agregar tokens base.**
  **Depende de:** T1.
  **Cubre:** RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-30.
  **Done when:** `shared/config/shop-chrome.ts` exporta `ShopChrome` (`shop`, `themeEnabled`), `LayoutOutletContext` con `setShopChrome` y `ShopOutletContext` con `state`, `retry` y `setThemeEnabled`; `src/styles.css` agrega `--color-header-bg`, `--color-header-border`, `--color-brand` y `--color-on-header` con los valores actuales; no se alteran `--color-background`, `--color-foreground`, `--color-card` ni `--color-muted`; el typecheck pasa.

- [x] **T5. Mover `use-shop` a `views/ShopScope/hooks/use-shop/`.**
  **Depende de:** T1.
  **Cubre:** RF-10, RF-52, RF-54, RF-55.
  **Done when:** `use-shop.ts` y su test viven en `views/ShopScope/hooks/use-shop/`; conservan los estados `loading`/`not-found`/`error`/`success`, `retry`, cancelación por `AbortController` y clave por `sellerAccountId` + intento; `SellerShop` ya no importa la copia privada; los tests siguen cubriendo éxito, `null`, error, reintento y respuestas viejas.

## Ámbito de tienda y chrome

- [x] **T6. Implementar `ShopScope` con lectura única y publicación de `shop`/`themeEnabled`.**
  **Depende de:** T4, T5.
  **Cubre:** RF-1, RF-2, RF-4, RF-10, RF-11, RF-29, RF-30, RF-52, RF-53, RF-54, RF-55, RF-58, RF-59, RF-60, RF-61, RF-62.
  **Done when:** `ShopScope` lee `sellerAccountId`, usa `useShop`, mantiene `themeEnabled` con valor inicial `true`, lo reinicia al cambiar de tienda y publica `{ shop, themeEnabled }` al `Layout`; el cleanup publica `{ shop: null, themeEnabled: true }`; expone `{ state, retry, setThemeEnabled }` por `Outlet context`; no bloquea a los hijos; no modifica `document.title`; los tests cubren publicación, limpieza, `retry`, cambio de tienda y supresión de tema.

- [x] **T7. Aplicar el tema y los tokens de header en `Layout`.**
  **Depende de:** T2, T4, T6.
  **Cubre:** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-47, RF-48, RF-49, RF-50, RF-51, RF-61, RF-62.
  **Done when:** `Layout` mantiene `chrome` y calcula variables solo cuando `chrome.shop !== null && chrome.themeEnabled`; aplica el estilo en el contenedor raíz; el header usa `bg-header-bg`, `border-header-border` y `text-on-header`; la marca usa `text-brand`; fuera de tienda o sin tema se usan los tokens base; el checkbox de `ProductSearch` usa `accent-accent`; los tests cubren tienda con tema, tienda sin tema, tema suprimido y ruta global.

- [x] **T8. Resolver el logo del header con respaldo al SVG por defecto.**
  **Depende de:** T6, T7.
  **Cubre:** RF-13, RF-14, RF-15, RF-16, RF-17, RF-30, RF-61.
  **Done when:** `Layout` muestra `chrome.shop.logo` en el slot del SVG cuando existe; si no hay tienda, no hay logo o el logo falla con `onError`, muestra `/favicon.svg`; el logo usa `object-contain`, `size-11`, `min-w-0`, `alt=""` y `aria-hidden`; el estado de error se reinicia al cambiar la URL; `document.title`, `index.html` y el favicon no cambian; los tests cubren logo presente, ausente, fallido y cambio de URL.

- [x] **T9. Promover `PublicationDetailContent` y sus piezas a `shared/components/`.**
  **Depende de:** nada.
  **Cubre:** RF-2, RF-31.
  **Done when:** `PublicationDetailContent`, `PublicationGallery`, `PublicationDetailStatus`, `PublicationShop` y `PUBLICATION_DETAIL_COPY` viven en `shared/components/PublicationDetailContent/`; no importan implementación privada de `views/PublicationDetail`; el contenido muestra galería, nombre, precio, stock, descripción y bloque de tienda; los tests de contenido siguen verdes.

- [x] **T10. Actualizar el detalle global para reutilizar el contenido compartido.**
  **Depende de:** T9.
  **Cubre:** RF-12, RF-23, RF-24, RF-26, RF-28, RF-38, RF-42, RF-43.
  **Done when:** `PublicationDetail` sigue en `/publication/:id`, usa `PublicationDetailContent` y `usePublicationDetail(id)` con tienda; no publica tema ni logo; no muestra descripción de tienda ni casilla de tienda; «Volver al catálogo» usa `resolveBackHref(from, null)`; los tests cubren ruta global, ausencia de casilla, ausencia de tema y retorno global.

- [x] **T11. Extender `usePublicationDetail` con `withShop` y crear `ShopPublicationDetail` con validación de pertenencia.**
  **Depende de:** T3, T6, T9.
  **Cubre:** RF-2, RF-11, RF-23, RF-25, RF-29, RF-30, RF-31, RF-32, RF-42, RF-46, RF-52, RF-53, RF-55, RF-58, RF-59, RF-60, RF-61, RF-62.
  **Done when:** `usePublicationDetail` acepta `{ withShop?: boolean }` y con `false` no lee tienda; `ShopPublicationDetail` lee `id` y `sellerAccountId`, consume `ShopOutletContext`, reutiliza `PublicationDetailContent` y `PublicationDetailStatus`, y renderiza «Volver al catálogo» siempre; si `publication.sellerAccountId !== sellerAccountId` renderiza `not-found`, no muestra contenido ni bloque de tienda y llama `setThemeEnabled(false)`; restaura `setThemeEnabled(true)` al desmontar o al volver a una publicación válida; los tests cubren carga, error, no visible, pertenencia válida, pertenencia inválida, supresión y restauración del tema.

## Buscador y navegación

- [x] **T12. Ampliar `ProductSearch` para el detalle anidado y el alcance de tienda.**
  **Depende de:** T3.
  **Cubre:** RF-33, RF-34, RF-35, RF-36, RF-37, RF-38, RF-39, RF-40, RF-41, RF-56, RF-57.
  **Done when:** `readSellerAccountId` reconoce `/shop/:sellerAccountId/publication/:id` y `/shop/:sellerAccountId`; la casilla «Solo tienda» aparece en ambas rutas, se inicializa marcada y se reinicia al cambiar de tienda; el envío marcado navega a `/shop/:id` con término, página 1 y tamaño activo; el envío desmarcado navega a `/`; término vacío no agrega `name`; el límite de 100 se respeta; Enter y lupa disparan el mismo submit; los tests cubren todos los casos y el detalle global sin casilla.

- [x] **T13. Propagar `sellerAccountId` en `CatalogResults` y `ProductGrid`.**
  **Depende de:** T3.
  **Cubre:** RF-27, RF-28, RF-44, RF-45.
  **Done when:** `CatalogResults` construye `from = { sellerAccountId: sellerAccountId ?? null, name, page, size }` y lo pasa a `ProductGrid`/`ProductCard`; el catálogo global usa `sellerAccountId: null`; paginación y cambio de tamaño siguen conservando `name` y `size`; los tests cubren ambos alcances y el `from` propagado.

- [x] **T14. Enlazar `ProductCard` al detalle anidado o global según el alcance.**
  **Depende de:** T13.
  **Cubre:** RF-27, RF-28.
  **Done when:** con `from.sellerAccountId` la tarjeta enlaza a `/shop/:sellerAccountId/publication/:id` y pasa `state={{ from }}`; sin tienda enlaza a `/publication/:id` con `state={{ from }}`; conserva activación por Espacio, `aria-label` «Ver <nombre>» y foco visible; los tests cubren ambos destinos.

- [x] **T15. Crear `ShopDescription` para el pie del catálogo.**
  **Depende de:** nada.
  **Cubre:** RF-18, RF-19, RF-20, RF-21, RF-22, RF-23, RF-24.
  **Done when:** el componente recibe `description: string | null`; con texto renderiza un `<footer>` centrado, con `border-t-2 border-border`, `px-4 py-3`, `break-words` y `min-w-0`; con `null` o vacío tras `trim()` no renderiza nada; no se usa en el detalle ni en rutas globales; los tests cubren con texto, sin texto y texto largo.

- [x] **T16. Migrar `SellerShop` al `ShopOutletContext` y agregar la descripción al pie.**
  **Depende de:** T6, T7, T13, T15.
  **Cubre:** RF-1, RF-18, RF-19, RF-20, RF-21, RF-22, RF-54, RF-55.
  **Done when:** `SellerShop` consume `state` y `retry` del contexto y ya no llama `useShop`; `not-found` redirige a `/` con `replace`; `loading`/`error` muestran `ShopStatus`; `success` monta `CatalogResults` con `sellerAccountId` y, si hay descripción, `ShopDescription` al pie; no renderiza la descripción en el detalle; los tests cubren los estados, el pie con/sin texto y el reintento.

- [x] **T17. Registrar las rutas anidadas de tienda.**
  **Depende de:** T6, T11, T16.
  **Cubre:** RF-2, RF-11, RF-25, RF-26, RF-29.
  **Done when:** `routes.tsx` monta `ShopScope` en `shop/:sellerAccountId` con hijos `index` (`SellerShop`) y `publication/:id` (`ShopPublicationDetail`) bajo `Layout`; el detalle global sigue en `publication/:id`; abrir, recargar y compartir las URLs reproduce el catálogo y el detalle; el header y `AccountSession` siguen montados.

## Pruebas de integración y cierre

- [x] **T18. Agregar integración del flujo catálogo → detalle → búsqueda → retorno.**
  **Depende de:** T8, T10, T11, T12, T13, T14, T16, T17.
  **Cubre:** RF-1, RF-2, RF-3, RF-4, RF-11, RF-12, RF-18, RF-19, RF-20, RF-21, RF-22, RF-29, RF-30, RF-33, RF-34, RF-35, RF-36, RF-37, RF-38, RF-39, RF-40, RF-41, RF-42, RF-43, RF-44, RF-45, RF-56, RF-57.
  **Done when:** un test recorre catálogo de tienda → tarjeta → detalle anidado con tema y marca; otro recorre la búsqueda marcada dentro de la tienda y la desmarcada al catálogo global con término, página 1 y tamaño; otro verifica «Volver al catálogo» con `from` conservando tienda, término, página y tamaño; otro confirma el pie de descripción; salir a rutas globales restaura los colores y el SVG; no hay recarga completa.

- [x] **T19. Agregar pruebas de pertenencia, respaldo y retorno directo.**
  **Depende de:** T7, T8, T11.
  **Cubre:** RF-17, RF-32, RF-53, RF-58, RF-59, RF-60, RF-61, RF-62, RF-63.
  **Done when:** un test verifica que una URL anidada con publicación de otro vendedor muestra no encontrada, no aplica el tema y mantiene «Volver al catálogo»; otro verifica que un fallo de tema o logo usa colores actuales y `/favicon.svg` con la página operativa; otro verifica que una entrada directa sin historial vuelve a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término; otro verifica el fallo de tienda en catálogo con error y reintento.

- [ ] **T20. Revisar accesibilidad, responsive y estados del corte completo.**
  **Depende de:** T12, T16, T17.
  **Cubre:** Requisitos no funcionales y RF-8, RF-9, RF-13, RF-16, RF-17, RF-19, RF-30, RF-33, RF-39, RF-42, RF-46, RF-51, RF-61.
  **Done when:** hay HTML semántico; foco visible en buscador, casilla, lupa, «Volver al catálogo», reintento, paginación y selector de tamaño; todos los controles accionables tienen área de al menos 44 px; la vista funciona en 320 px, tablet y escritorio sin scroll horizontal; el logo y la descripción no desbordan; el título de la pestaña y el favicon no cambian; los estados de carga, vacío, error y reintento son visibles y anunciados.

- [x] **T21. Ejecutar la verificación completa del repositorio.**
  **Depende de:** T20.
  **Cubre:** RF-1 a RF-63.
  **Done when:** `npm run lint` pasa sin warnings; `npm run coverage` y `npm run coverage:check` alcanzan el mínimo de 90 % de líneas; `npm run build` compila; `npm run verify` finaliza correctamente.
