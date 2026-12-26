# Spec 008 — Carrito de compras multi-tienda en el storefront

## Contexto y objetivo
El storefront hoy permite descubrir productos, navegar tiendas y ver detalles de publicaciones, pero no permite armar una compra: el visitante no puede guardar productos de una o varias tiendas mientras recorre el catálogo. Este corte incorpora un carrito de compras que vive únicamente en el navegador, con carritos independientes por tienda que coexisten en el mismo dispositivo, vencen a las 2 horas desde su última edición y se acceden desde un icono siempre visible en el header con un sidebar lateral derecho. En las vistas globales el visitante ve un resumen por tienda y puede entrar a la tienda o eliminar el carrito; dentro de una tienda ve y ajusta los productos de esa tienda, con un botón «Continuar la compra» que en este corte queda solo visible y sin acción. El alcance es exclusivamente visual y de comportamiento del storefront: no hay compra, reserva de stock, pedidos, pagos ni cambios de backend.

## Usuarios / actores
- Visitante anónimo del storefront.
- Visitante con sesión de cuenta iniciada, que usa el mismo carrito local del navegador.
- Vendedor que publica productos y define stock fuera de este repositorio, sin cambios en este corte.

## Historias de usuario
- H1: Como visitante quiero guardar productos de una tienda en un carrito para volver a comprarlos más tarde sin perderlos al cerrar la pestaña.
- H2: Como visitante quiero armar carritos de varias tiendas a la vez para comparar y continuar después por cada tienda.
- H3: Como visitante quiero ver el carrito siempre disponible en el header y saber de un vistazo cuántas tiendas o unidades tengo según dónde esté navegando.
- H4: Como visitante quiero en las vistas globales ver un resumen compacto de cada carrito por tienda, entrar a su tienda y eliminarlo si ya no lo quiero.
- H5: Como visitante quiero dentro de una tienda revisar los productos de su carrito, ajustar cantidades y quitar productos con confirmación.
- H6: Como visitante quiero agregar productos desde el detalle con la cantidad que elijo y desde la tarjeta del catálogo en un solo paso.
- H7: Como visitante quiero que el carrito respete el stock disponible de cada producto y me avise visualmente cuando no se puede agregar o incrementar más.
- H8: Como visitante quiero que los totales sean claros aunque una tienda tenga productos en monedas distintas y que la interfaz sea usable desde el celular y con teclado.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: EL SISTEMA mostrará siempre el icono de carrito en el header del storefront en todas las rutas.
- RF-2: EL SISTEMA dibujará el icono de carrito con el icono `ShoppingCart` de `lucide-react`, trazo en color de acento y tamaño `size-7`.
- RF-3: EL SISTEMA mostrará junto al icono de carrito un badge relleno en color de acento con el contador correspondiente.
- RF-4: EL SISTEMA ubicará el icono de carrito a la izquierda del botón de menú (hamburguesa) en pantallas pequeñas.
- RF-5: EL SISTEMA ubicará el icono de carrito inmediatamente a la izquierda del buscador en pantallas medianas y grandes.
- RF-6: EL SISTEMA dibujará el icono del botón de menú (hamburguesa) con tamaño `size-7`.
- RF-7: MIENTRAS el visitante navega una vista global (`/` o `/publication/{productRef}`), EL SISTEMA mostrará en el badge la cantidad de carritos vigentes.
- RF-8: MIENTRAS el visitante navega dentro de una tienda (`/shop/{shopSlug}` o su detalle de publicación), EL SISTEMA mostrará en el badge la suma de unidades del carrito de esa tienda.
- RF-9: SI el visitante está dentro de una tienda sin carrito vigente para esa tienda, ENTONCES EL SISTEMA mostrará 0 en el badge.
- RF-10: EL SISTEMA mantendrá un carrito independiente por tienda identificada por `sellerAccountId`.
- RF-11: EL SISTEMA permitirá que coexistan varios carritos vigentes en el mismo navegador.
- RF-12: EL SISTEMA persistirá los carritos en `localStorage` para que sobrevivan al cierre y reapertura de la pestaña.
- RF-13: EL SISTEMA guardará en cada carrito los datos públicos de la tienda (`shopSlug`, nombre y `sellerAccountId`), sus ítems (producto, precio unitario, moneda, cantidad y stock) y la marca temporal `updatedAt` de su última edición.
- RF-14: CUANDO el visitante agrega, incrementa, reduce o quita un producto, EL SISTEMA actualizará `updatedAt` del carrito correspondiente.
- RF-15: CUANDO transcurren 2 horas desde `updatedAt` de un carrito, EL SISTEMA descartará ese carrito.
- RF-16: EL SISTEMA descartará los carritos vencidos antes de contarlos en el badge o listarlos en el sidebar.
- RF-17: SI `localStorage` contiene carritos con forma inválida o no se puede leer o escribir, ENTONCES EL SISTEMA descartará los datos inválidos y mantendrá el storefront operativo.
- RF-18: CUANDO el visitante quita el último producto de un carrito, EL SISTEMA descartará ese carrito.
- RF-19: CUANDO el visitante agrega un producto desde el detalle de publicación, EL SISTEMA añadirá al carrito del vendedor del producto la cantidad seleccionada.
- RF-20: EL SISTEMA ofrecerá en el detalle de publicación una selección de cantidad válida antes de agregar el producto.
- RF-21: CUANDO el visitante agrega un producto desde la acción rápida de una tarjeta del catálogo, EL SISTEMA añadirá una unidad al carrito del vendedor del producto.
- RF-22: EL SISTEMA agregará el producto al carrito de su vendedor tanto si el visitante está en una vista global como si está dentro de una tienda.
- RF-23: CUANDO el visitante agrega un producto que ya existe en el carrito de su vendedor, EL SISTEMA incrementará la cantidad existente sin duplicar la línea.
- RF-24: DONDE el producto tenga stock configurado con valor no nulo, EL SISTEMA limitará la cantidad del producto en el carrito a ese stock.
- RF-25: DONDE el producto tenga stock nulo, EL SISTEMA permitirá cantidad ilimitada del producto en el carrito.
- RF-26: SI el producto tiene stock igual a 0, ENTONCES EL SISTEMA bloqueará su alta y cualquier incremento de cantidad.
- RF-27: SI la cantidad resultante al agregar un producto supera el stock configurado, ENTONCES EL SISTEMA ajustará la cantidad resultante al stock configurado sin superarlo.
- RF-28: CUANDO el visitante agrega un producto correctamente, EL SISTEMA actualizará el badge y el sidebar sin recargar la página.
- RF-29: CUANDO el visitante activa el icono de carrito, EL SISTEMA abrirá el sidebar de carrito deslizándose desde el lado derecho.
- RF-30: EL SISTEMA mantendrá el menú de cuenta deslizándose desde el lado izquierdo.
- RF-31: CUANDO el visitante cierra el sidebar de carrito mediante el botón de cierre, la tecla Escape o el fondo, EL SISTEMA cerrará el sidebar y devolverá el foco al control que lo abrió.
- RF-32: CUANDO el visitante abre `/shop/{shopSlug}?cart=open`, EL SISTEMA abrirá el sidebar de carrito de esa tienda.
- RF-33: MIENTRAS el visitante está en una vista global, EL SISTEMA mostrará en el sidebar una preview compacta por cada carrito vigente, listadas verticalmente.
- RF-34: EL SISTEMA mostrará en cada preview global el nombre de la tienda, la cantidad total de unidades y el total del carrito.
- RF-35: DONDE un carrito contenga productos en distintas monedas, EL SISTEMA mostrará sus totales separados por moneda.
- RF-36: EL SISTEMA mostrará en la esquina superior derecha de cada preview global un icono `X` para eliminar el carrito.
- RF-37: CUANDO el visitante activa el icono `X` de una preview global, EL SISTEMA abrirá un modal de confirmación antes de eliminar el carrito.
- RF-38: CUANDO el visitante confirma la eliminación del carrito desde la vista global, EL SISTEMA eliminará ese carrito y actualizará el badge y el listado.
- RF-39: SI el visitante cancela el modal de confirmación del carrito, ENTONCES EL SISTEMA conservará el carrito sin cambios.
- RF-40: CUANDO el visitante hace clic en cualquier parte de una preview global fuera del icono `X` y del modal de confirmación, EL SISTEMA navegará a `/shop/{shopSlug}?cart=open` de la tienda de ese carrito.
- RF-41: MIENTRAS el visitante está en una vista global sin carritos vigentes, EL SISTEMA mostrará el sidebar con un estado vacío sin previews.
- RF-42: EL SISTEMA mostrará una preview global por tienda sin mezclar productos de carritos distintos.
- RF-43: MIENTRAS el visitante está dentro de una tienda, EL SISTEMA mostrará en el sidebar los ítems del carrito de esa tienda.
- RF-44: EL SISTEMA mostrará en cada ítem del carrito de la tienda el nombre del producto, la cantidad seleccionada, el precio unitario y el total de la línea.
- RF-45: EL SISTEMA mostrará en cada ítem los iconos `-` y `+` para ajustar la cantidad.
- RF-46: CUANDO el visitante activa `+`, EL SISTEMA incrementará la cantidad del producto en una unidad.
- RF-47: SI el producto alcanzó su stock configurado o tiene stock 0, ENTONCES EL SISTEMA bloqueará el incremento de cantidad.
- RF-48: CUANDO el visitante activa `-`, EL SISTEMA reducirá la cantidad del producto en una unidad sin dejarla por debajo de 1.
- RF-49: EL SISTEMA ajustará la cantidad de los ítems sin llamar al backend.
- RF-50: EL SISTEMA mostrará en la esquina superior derecha de cada ítem del carrito de la tienda un icono `X` para quitar el producto.
- RF-51: CUANDO el visitante activa el icono `X` de un ítem, EL SISTEMA abrirá un modal de confirmación antes de quitar el producto.
- RF-52: CUANDO el visitante confirma la eliminación de un ítem, EL SISTEMA quitará ese producto del carrito y actualizará badge, totales y listado.
- RF-53: SI el visitante cancela el modal de confirmación del ítem, ENTONCES EL SISTEMA conservará el producto y su cantidad sin cambios.
- RF-54: CUANDO el carrito de la tienda tiene al menos un ítem, EL SISTEMA mostrará debajo de la lista un botón de ancho completo, relleno con el color de acento de la tienda y con el texto «Continuar la compra».
- RF-55: EL SISTEMA mostrará el botón «Continuar la compra» sin ejecutar navegación ni llamada a API.
- RF-56: MIENTRAS el visitante está dentro de una tienda sin ítems en su carrito, EL SISTEMA mostrará el sidebar de esa tienda con un estado vacío sin ítems.
- RF-57: EL SISTEMA mostrará ambos modales de confirmación con título, mensaje, acción de confirmar y acción de cancelar.
- RF-58: EL SISTEMA dará foco inicial al modal de confirmación, permitirá cerrarlo con Escape y devolverá el foco al control que lo abrió.
- RF-59: EL SISTEMA impedirá que el foco salga del modal de confirmación mientras esté abierto.
- RF-60: MIENTRAS el modal de confirmación está abierto, EL SISTEMA impedirá la interacción con el sidebar que está detrás.

## Requisitos no funcionales
- Todos los textos de interfaz estarán en español, incluidos nombres accesibles, estados vacíos, modales y anuncios de estado.
- Se conservará el lenguaje visual actual del storefront, el tema de la tienda cuando corresponda y el formato de precios existente.
- La interfaz será responsive desde 320 px, con HTML semántico, navegación por teclado, foco visible y diálogos y estados accesibles.
- Las acciones con iconos tendrán nombre accesible y áreas de interacción de al menos 44 px.
- El carrito se actualizará sin recargar el documento ni consultar al backend al ajustar cantidades.
- El carrito usará solo los contratos públicos de lectura ya consumidos por el storefront (`/catalog/...` y `/accounts/...`); no se agregarán endpoints.
- No se incorporarán secretos, telemetría ni lógica de servidor al navegador.
- El carrito no cambiará el título de la pestaña ni el favicon del navegador.

## Casos límite
- `localStorage` vacío: no hay carritos, el badge muestra 0 y el sidebar muestra estado vacío (RF-9, RF-41, RF-56).
- `localStorage` con datos corruptos, con carritos de forma inválida o no disponible: los datos inválidos se descartan y el storefront sigue operativo (RF-17).
- Pestaña cerrada y reabierta antes de 2 horas: los carritos vigentes y `updatedAt` se conservan (RF-12, RF-13).
- Carrito sin ediciones durante 2 horas, incluso con la página abierta: se descarta y deja de contar/listarse (RF-15, RF-16).
- Varias tiendas con carritos simultáneos: cada una tiene su carrito y su preview sin mezclarse (RF-10, RF-11, RF-42).
- Carrito con productos en monedas distintas: los totales se muestran separados por moneda tanto en la preview global como en el carrito de la tienda (RF-35).
- Producto con stock nulo: la cantidad no tiene tope (RF-25).
- Producto con stock 0: no se puede agregar ni incrementar (RF-26).
- Producto con stock configurado y cantidad ya existente: agregar o incrementar nunca supera el stock y el excedente se ajusta al tope (RF-24, RF-27, RF-47).
- Cantidad en 1 al pulsar `-`: no baja de 1; quitar el producto requiere usar `X` con confirmación (RF-48, RF-50, RF-51).
- Quitar el último producto de un carrito: el carrito se descarta y deja de mostrarse (RF-18).
- Clic en el icono `X` de una preview: abre el modal y no navega; confirmar elimina, cancelar conserva, Escape cierra sin cambios (RF-36 a RF-39).
- Clic fuera del icono `X` en una preview: navega a la tienda con `?cart=open` (RF-40).
- Abrir `/shop/{shopSlug}?cart=open` sin carrito para esa tienda: el sidebar se abre y muestra estado vacío (RF-32, RF-56).
- Eliminar un producto con `X`: el modal bloquea el sidebar de fondo, Escape/cancelar conserva, confirmar actualiza badge, totales y lista (RF-50 a RF-53, RF-57 a RF-60).
- Nombres largos de tienda o producto y múltiples monedas en 320 px: el contenido se ajusta sin desbordar horizontalmente (Requisitos no funcionales).
- Pulsar «Continuar la compra»: no navega ni realiza llamada a API (RF-55).
- Agregar desde la tarjeta del catálogo global: si no se pueden resolver los datos públicos del vendedor o la tienda con las lecturas existentes, no se agrega el producto y se informa el error sin romper el catálogo.

## Fuera de alcance
- Crear pedidos, iniciar compra, reservar stock, cobrar o integrar pagos.
- Crear endpoints nuevos o modificar contratos de `fes-catalog-api`, `fes-account-api` u otro backend.
- Modificar `fes-catalog-api` para el tratamiento de stock nulo como ilimitado (RF-15 ya existente).
- Implementar eventos RabbitMQ/Kafka ni notificaciones.
- Modificar `fes-order-api`, `fes-payment-api`, `fes-panel-api`, `fes-panel-web`, `fes-account-api`, `fes-catalog-api` ni `fes-infra`.
- Dar acción real al botón «Continuar la compra».
- Sincronizar el carrito entre dispositivos, cuentas o pestañas, o fusionarlo con una cuenta.
- Actualizar automáticamente precios o stock desde el backend después de agregar un producto.
- Checkout, autenticación, Keycloak u otros flujos de negocio no descritos en esta spec.
- Rediseño general del storefront, del header, del catálogo o del lenguaje visual.
- Cambiar el título de la pestaña o el favicon del navegador.

## Criterios de finalización
- Todos los RF verificables están implementados y cubiertos por sus comprobaciones.
- Demostración manual: el icono de carrito aparece siempre en el header en la posición responsive acordada; el contador muestra carritos en vistas globales y unidades de la tienda dentro de una tienda.
- Demostración manual: se pueden crear carritos de varias tiendas desde el detalle y desde la tarjeta del catálogo; el carrito persiste al cerrar y reabrir la pestaña y vence a las 2 horas de su última edición.
- Demostración manual: el sidebar se abre desde la derecha, el menú de cuenta sigue abriéndose desde la izquierda; en vistas globales se listan previews por tienda con acceso a `/shop/{shopSlug}?cart=open` y borrado confirmado; dentro de una tienda se listan ítems con controles `-`/`+`, borrado confirmado y botón «Continuar la compra» sin acción.
- Comprobación de stock: stock nulo permite cantidad ilimitada, stock 0 bloquea agregar e incrementar y el stock configurado es tope efectivo.
- Comprobación de monedas: los totales se muestran separados por moneda cuando hay monedas distintas.
- Comprobación de accesibilidad y responsive en 320 px y escritorio: navegación por teclado, foco visible, diálogos y estados accesibles, y sin desbordes.
- Comprobación de alcance: no hay llamadas nuevas ni cambios de backend, no se ejecuta compra/reserva y «Continuar la compra» no navega ni llama a APIs.

## Dudas abiertas
Ninguna.
