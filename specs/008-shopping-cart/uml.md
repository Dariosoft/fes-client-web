# UML 008 — Carrito de compras multi-tienda en el storefront

Diagramas del desarrollo planificado para `client-web` en la rama `008/feat-shopping-cart`. Reflejan `spec.md`, `plan.md` y `tasks.md`. Los identificadores de Mermaid conservan los nombres previstos en el código. No se inventan capas ni servicios fuera de este repositorio: el carrito vive solo en el navegador y no agrega endpoints, dependencias ni lógica de servidor.

## Contrato local y alcance

El carrito se persiste en `localStorage` bajo la clave versionada `fes-client-web:cart:v1` con la forma `{ "version": 1, "carts": ShopCart[] }`:

```json
{
  "version": 1,
  "carts": [
    {
      "sellerAccountId": "8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b",
      "shopSlug": "bazar-del-sur-b7k2m9",
      "shopName": "Bazar del Sur",
      "items": [
        {
          "productId": "product-1",
          "name": "Zapatillas urbanas",
          "unitPrice": 45999.5,
          "currency": "ARS",
          "quantity": 2,
          "stock": 3
        }
      ],
      "updatedAt": 1766400000000
    }
  ]
}
```

- Un `ShopCart` por `sellerAccountId`; varios carritos coexisten en el mismo navegador. El `shopSlug` guardado es el canónico `buildShopSlug(shop)` (`{slug}-{publicId}`) y `updatedAt` es la última edición efectiva.
- `CART_TTL_MS = 2 * 60 * 60 * 1000`; un carrito vence cuando `now - updatedAt >= CART_TTL_MS` y se poda antes de contarse en el badge o listarse. Los datos con forma inválida o un fallo de `localStorage` se descartan sin romper el storefront.
- El modo del carrito depende de la ruta resuelta con `matchPath`:

| Ruta | `CartRouteTarget` | Badge | Contenido del sidebar |
| --- | --- | --- | --- |
| `/`, `/publication/:productRef` | `{ mode: 'global' }` | cantidad de carritos vigentes (`carts.length`) | `GlobalCartList`: una preview por tienda con acceso a `/shop/{shopSlug}?cart=open` y borrado confirmado |
| `/shop/:shopSlug`, `/shop/:shopSlug/publication/:productRef` | `{ mode: 'shop', shopSlug, sellerAccountId }` | suma de unidades del carrito de la tienda (0 si no hay) | `ShopCartList`: ítems con `-`/`+`, `X` confirmado y «Continuar la compra» sin acción |
| Cualquier otra ruta | `{ mode: 'global' }` | cantidad de carritos vigentes | previews globales |

- No se crean rutas nuevas ni se modifica `src/app/routes.tsx`. `?cart=open` abre el sidebar en modo tienda y al cerrarlo se elimina solo ese parámetro con `replace`.
- Las únicas lecturas externas del alta son las ya existentes: `GET {VITE_API_BASE_URL}/catalog/publication/{productRef}` (`getPublication`) y `GET {VITE_API_BASE_URL}/accounts/shops/by-account/{sellerAccountId}` (`getPublicShopByAccount`). El alta dentro de una tienda usa el `PublicShop` ya resuelto y no hace red. No hay escrituras ni llamadas a `/orders` o `/payments`.

## Flujo principal

Alta rápida desde una tarjeta del catálogo global (`shop === null`), actualización del badge, apertura del sidebar, navegación a la tienda con `?cart=open`, ajuste local de cantidad sin red y eliminación de un ítem con confirmación. En el catálogo de tienda, `ProductCard` recibe `shop` y el alta no consulta las APIs; en el detalle, `AddToCartPanel` aplica el mismo `addItem` con la cantidad elegida.

```mermaid
sequenceDiagram
  autonumber
  actor Visitante
  participant QuickAddButton
  participant useAddToCart
  participant getPublication
  participant getPublicShopByAccount
  participant CartProvider
  participant cartOperations as cart-operations
  participant cartStorage as cart-storage
  participant localStorage
  participant CartButton
  participant CartSidebar
  participant GlobalCartPreview
  participant ShopCartList
  participant ShopCartItem
  participant ConfirmDialog
  participant Router as Router y ShopScope

  Note over Visitante,Router: Vista global "/" — tarjeta del catálogo (shop = null)
  Visitante->>QuickAddButton: clic en "Agregar {producto} al carrito"
  QuickAddButton->>useAddToCart: addFromCard({ product, shop: null })
  useAddToCart->>getPublication: GET /catalog/publication/{productRef}
  getPublication-->>useAddToCart: PublicationDetail o null/Error
  alt Lectura de publicación o tienda falla, devuelve null o vendedor no coincide
    useAddToCart-->>QuickAddButton: error accesible, sin modificar el carrito ni navegar
  else Tienda resuelta
    useAddToCart->>getPublicShopByAccount: GET /accounts/shops/by-account/{sellerAccountId}
    getPublicShopByAccount-->>useAddToCart: PublicShop (sellerAccountId, slug, publicId, name)
    useAddToCart->>CartProvider: addItem(shop, snapshot, quantity = 1)
    CartProvider->>cartOperations: addCartItem(carts, shop, item, 1, Date.now())
    cartOperations-->>CartProvider: carts siguientes + changed (tope por stock, updatedAt)
    CartProvider->>CartProvider: setCarts(next) solo si changed
    CartProvider->>cartStorage: writeCartStorage(localStorage, { version: 1, carts })
    cartStorage->>localStorage: setItem("fes-client-web:cart:v1", json)
    CartProvider-->>CartButton: badge global = carts.length
    CartProvider-->>CartSidebar: GlobalCartList con una preview por tienda
  end

  Note over Visitante,Router: Sidebar global y navegación a la tienda
  Visitante->>CartButton: clic (openCart)
  CartButton->>CartProvider: openCart()
  CartProvider-->>CartSidebar: isOpen = true
  CartSidebar->>GlobalCartPreview: preview (shopName, unidades, CartTotals por moneda, X)
  Visitante->>GlobalCartPreview: clic en la preview fuera de X
  GlobalCartPreview->>Router: Link a buildShopPath(shopSlug) + "?cart=open" (onClick openCart)
  Router-->>CartProvider: CartRouteTarget { mode: "shop", shopSlug, sellerAccountId }
  CartProvider->>cartStorage: readCartStorage + pruneExpiredCarts(now)
  Note over CartProvider: ?cart=open en modo tienda abre el sidebar; ShopScope resuelve la tienda
  CartSidebar->>ShopCartList: ítems del carrito activo
  ShopCartList->>ShopCartItem: nombre, cantidad, precio unitario, total de línea, -, +, X

  Note over Visitante,Router: Ajuste y eliminación dentro de la tienda (sin backend)
  Visitante->>ShopCartItem: +
  ShopCartItem->>CartProvider: incrementItem(sellerAccountId, productId)
  CartProvider->>cartOperations: incrementCartItem(..., Date.now())
  cartOperations-->>CartProvider: carts siguientes + changed
  CartProvider->>cartStorage: writeCartStorage(localStorage, ...)
  Visitante->>ShopCartItem: X
  ShopCartItem->>CartSidebar: pendingRemoval = { kind: "item", sellerAccountId, productId, productName }
  CartSidebar->>ConfirmDialog: isOpen (sidebar con isSuspended)
  Visitante->>ConfirmDialog: Confirmar
  ConfirmDialog->>CartSidebar: onConfirm()
  CartSidebar->>CartProvider: removeItem(sellerAccountId, productId)
  CartProvider->>cartOperations: removeCartItem(..., Date.now()) (descarta carrito si queda vacío)
  CartProvider-->>CartButton: badge de tienda = getCartUnitCount(activeCart ?? vacío)
```

## Estructura de módulos

```mermaid
flowchart TB
  subgraph Entry["src/app · composición y vistas"]
    Routes["routes.tsx<br/>sin cambios de rutas"]
    Layout["views/Layout/Layout.tsx<br/>CartProvider + grilla de header + CartSidebar"]
    Storefront["views/Storefront/Storefront.tsx"]
    SellerShop["views/SellerShop/SellerShop.tsx<br/>pasa state.shop"]
    ShopScope["views/ShopScope/ShopScope.tsx<br/>ShopChrome.shop"]
    PubDetail["views/PublicationDetail/PublicationDetail.tsx"]
    ShopPubDetail["views/ShopPublicationDetail/ShopPublicationDetail.tsx"]
    RenderWithCart["src/test/render-with-cart.tsx<br/>router + CartProvider para pruebas"]
  end

  subgraph Provider["shared/components/Cart"]
    CartContext["CartProviderContext.ts<br/>carts · target · activeCart · isOpen · acciones"]
    CartProvider["ui/CartProvider.tsx<br/>estado · persistencia · TTL · ?cart=open"]
    UseCart["hooks/use-cart/use-cart.ts<br/>useCart()"]
    UseAddToCart["hooks/use-add-to-cart/use-add-to-cart.ts<br/>useAddToCart()"]
    CartCopy["constants.ts<br/>copias en español"]
    CartButton["ui/CartButton.tsx<br/>ShoppingCart size-7 + badge"]
    CartSidebar["ui/CartSidebar.tsx<br/>pendingRemoval + aria-live"]
    GlobalCartList["ui/GlobalCartList.tsx"]
    GlobalCartPreview["ui/GlobalCartPreview.tsx"]
    ShopCartList["ui/ShopCartList.tsx"]
    ShopCartItem["ui/ShopCartItem.tsx"]
    CartTotals["ui/CartTotals.tsx"]
    QuickAddButton["ui/QuickAddButton.tsx"]
    AddToCartPanel["ui/AddToCartPanel.tsx"]
  end

  subgraph Domain["shared/lib/cart · dominio puro sin React"]
    CartTypes["cart-types.ts<br/>ShopCart · CartItem · CartStorage<br/>CartCurrencyTotal · CartRouteTarget"]
    CartConstantsLib["cart-constants.ts<br/>CART_STORAGE_KEY · CART_STORAGE_VERSION · CART_TTL_MS"]
    CartStorageFn["cart-storage.ts<br/>readCartStorage · writeCartStorage"]
    CartOps["cart-operations.ts<br/>addCartItem · incrementCartItem · decrementCartItem<br/>removeCartItem · removeCart · pruneExpiredCarts<br/>getCartUnitCount · getCartTotalsByCurrency"]
    CartRoute["cart-route-target.ts<br/>matchPath global / tienda"]
  end

  subgraph Shared["shared · chrome y reutilizables existentes"]
    Sidebar["LeftOverlaySidebar.tsx + .css<br/>side: left | right · isSuspended"]
    AccountSession["AccountSession/ui/AccountSession.tsx<br/>sidebar izquierdo sin cambios"]
    Confirm["ConfirmDialog/ConfirmDialog.tsx<br/>modal accesible z-[80]"]
    Urls["storefront-urls.ts<br/>buildShopSlug · buildProductRef · buildShopPath"]
    FormatPrice["format-price.ts<br/>formatPrice(price, currency)"]
    DetailContent["PublicationDetailContent.tsx"]
    CatalogResults["CatalogResults/CatalogResults.tsx<br/>shop?: PublicShop | null"]
    Groups["CatalogResults/ProductCategoryGroups/ProductCategoryGroups.tsx"]
    ProductGrid["CatalogResults/ProductGrid/ProductGrid.tsx"]
    ProductCard["CatalogResults/ProductCard/ProductCard.tsx<br/>shop + QuickAddButton"]
  end

  subgraph Api["shared/api · lecturas públicas existentes"]
    GetPub["catalog/get-publication/get-publication.ts<br/>GET /catalog/publication/{productRef}"]
    GetShopByAccount["account/get-public-shop-by-account/get-public-shop-by-account.ts<br/>GET /accounts/shops/by-account/{sellerAccountId}"]
  end

  Storage[("localStorage<br/>fes-client-web:cart:v1")]

  Routes --> Layout
  Layout --> Storefront
  Layout --> SellerShop
  Layout --> ShopScope
  Layout --> PubDetail
  Layout --> ShopPubDetail
  ShopScope --> SellerShop
  ShopScope --> ShopPubDetail

  Layout -->|"currentShop = chrome.shop"| CartProvider
  Layout --> CartButton
  Layout --> CartSidebar
  Layout --> AccountSession
  AccountSession --> Sidebar

  CartButton --> UseCart
  CartSidebar --> UseCart
  CartSidebar --> GlobalCartList
  CartSidebar --> ShopCartList
  CartSidebar --> Confirm
  CartSidebar --> Sidebar
  GlobalCartList --> GlobalCartPreview
  GlobalCartPreview --> CartTotals
  GlobalCartPreview --> Urls
  ShopCartList --> ShopCartItem
  ShopCartList --> CartTotals
  ShopCartItem --> UseCart
  CartTotals --> FormatPrice

  AddToCartPanel --> UseAddToCart
  QuickAddButton --> UseAddToCart
  UseAddToCart --> UseCart
  UseAddToCart --> GetPub
  UseAddToCart --> GetShopByAccount
  UseAddToCart --> Urls

  Storefront --> CatalogResults
  SellerShop --> CatalogResults
  CatalogResults --> Groups
  CatalogResults --> ProductGrid
  Groups --> ProductGrid
  ProductGrid --> ProductCard
  ProductCard --> QuickAddButton
  PubDetail --> DetailContent
  ShopPubDetail --> DetailContent
  DetailContent --> AddToCartPanel

  CartProvider --> CartContext
  CartProvider --> CartOps
  CartProvider --> CartStorageFn
  CartProvider --> CartRoute
  CartProvider --> CartCopy
  CartButton --> CartCopy
  CartSidebar --> CartCopy
  UseCart --> CartContext
  CartOps --> CartTypes
  CartOps --> CartConstantsLib
  CartStorageFn --> CartTypes
  CartStorageFn --> CartOps
  CartRoute --> CartTypes
  CartStorageFn <--> Storage

  RenderWithCart -.-> CartProvider
```

## Notas de alineación con la arquitectura

- `shared/lib/cart/` es dominio puro (tipos, constantes, validación, operaciones y totales) sin React ni acceso a APIs; `cart-storage.ts` es la única pieza que conoce `localStorage` y su clave versionada.
- `CartProvider` es el único dueño del estado compartido de chrome: lo consumen `CartButton`, `CartSidebar`, `ShopCartItem`, `GlobalCartPreview`, `ShopCartList` y los hooks `useCart`/`useAddToCart`. `Layout` lo monta con `currentShop={chrome.shop}`, por lo que el sidebar y el modal heredan las variables CSS del tema de tienda; `ConfirmDialog` se renderiza como hermano del sidebar para quedar por encima (`z-[80]` frente a `z-[70]`) y suspenderlo con `isSuspended`.
- `LeftOverlaySidebar` conserva el valor por defecto `side="left"` para `AccountSession` y recibe `side="right"` desde `CartSidebar`; el menú de cuenta no cambia de lado.
- `QuickAddButton` y `AddToCartPanel` delegan en `useAddToCart`, que reutiliza `useCart` y los clientes existentes `getPublication` y `getPublicShopByAccount`; no se crea un cliente ni endpoint nuevo. La cadena `SellerShop → CatalogResults → ProductCategoryGroups/ProductGrid → ProductCard` propaga `shop` sin introducir capas nuevas y `Storefront` la deja en `null`.
- `CartTotals` reutiliza `formatPrice` y `GlobalCartPreview` reutiliza `buildShopPath` de `storefront-urls`; el alta de tienda toma `shopSlug = buildShopSlug(shop)` y el alta global resuelve el mismo slug a partir de la tienda devuelta por la API.
- Los estilos se mantienen en los dueños con utilidades Tailwind y, para el lado del panel, en `LeftOverlaySidebar.css`; no se toca `src/styles.css`, `document.title`, el favicon ni los manifiestos.
