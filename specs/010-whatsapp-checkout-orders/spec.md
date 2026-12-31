# Spec 010 — Checkout por WhatsApp, compras realizadas y pantalla compartida del pedido

## Contexto y objetivo
El storefront ya permite armar carritos por tienda (spec 008) y autenticarse con una cuenta (spec 009), pero el botón «Continuar la compra» todavía no inicia una compra y no existe una vista de pedidos. Este corte conecta el carrito con un checkout por tienda donde el comprador revisa productos, cantidades y totales por moneda, elige una dirección guardada o carga una nueva, agrega observaciones opcionales y crea un pedido en `fes-order-api`; luego aterriza en una pantalla de pedido compartida por WhatsApp que exige sesión y muestra el detalle, el timeline, las pills de estado, el flyer de exclusividad y las acciones disponibles según el rol. Además incorpora la sección «Compras realizadas» en el menú para visitantes con sesión y su listado de compras. El envío real del mensaje por WhatsApp o correo lo realiza `fes-notifications-api` según el método de contacto configurado en `shop_specs`; este repositorio no envía mensajes reales ni conversa divisas, solo crea el pedido y consume los contratos públicos de cuenta, catálogo y pedidos.

## Usuarios / actores
- Comprador con sesión iniciada que arma un carrito en una tienda y quiere enviar el pedido por WhatsApp.
- Comprador con sesión iniciada que prefiere cargar una dirección nueva dentro del checkout.
- Comprador con sesión iniciada que consulta sus compras en «Compras realizadas» o en la pantalla del pedido.
- Vendedor dueño de una tienda que abre el link compartido del pedido para aceptarlo, prepararlo, editarlo y enviarlo.
- Visitante sin sesión que abre un link compartido de pedido o las rutas protegidas de checkout y compras y debe autenticarse para continuar.
- Visitante sin sesión que ve el menú lateral sin la sección «Compras realizadas».
- Visitante anónimo o con sesión que pulsa «Continuar la compra» en el carrito.

## Historias de usuario
- H1: Como comprador quiero revisar en un checkout los productos, cantidades y totales de mi carrito para confirmar lo que voy a pedir.
- H2: Como comprador quiero elegir una dirección guardada de mi cuenta para usarla como dirección de entrega sin volver a escribirla.
- H3: Como comprador quiero cargar una dirección nueva en el mismo checkout para poder pedir aunque no tenga direcciones guardadas y reutilizarla en futuras compras.
- H4: Como comprador quiero agregar observaciones opcionales al pedido para dar indicaciones de entrega.
- H5: Como comprador quiero crear el pedido y que me lleve a la pantalla del pedido para revisar su estado.
- H6: Como comprador quiero ver la sección «Compras realizadas» en el menú cuando tengo sesión y consultar mis compras con un resumen y su estado.
- H7: Como comprador quiero abrir un pedido desde el link compartido por WhatsApp y ver número de pedido, fecha, ítems, totales por moneda, dirección, observaciones y timeline.
- H8: Como comprador quiero ver el estado de mi pedido con colores y etiquetas claras que no dependan del tema de la tienda.
- H9: Como comprador quiero confirmar que recibí el pedido cuando el vendedor ya lo envió.
- H10: Como vendedor dueño de una tienda quiero abrir el pedido compartido para aceptarlo cuando está realizado.
- H11: Como vendedor dueño de una tienda quiero editar cantidades, agregar productos de mi catálogo o quitar productos mientras el pedido está en preparación, guardar los cambios y luego enviarlo.
- H12: Como visitante sin sesión quiero que al abrir un link de pedido, el checkout o mis compras se me pida iniciar sesión y volver al destino para no perder el contexto.
- H13: Como comprador con productos en monedas distintas quiero completar un único pedido y ver los totales separados por moneda sin conversión.
- H14: Como usuario quiero un flyer de exclusividad que me indique qué acciones corresponden al otro rol.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO el visitante pulsa el botón «Continuar la compra» del carrito de una tienda, EL SISTEMA navegará a `/checkout/{sellerAccountId}` de esa tienda.
- RF-2: SI se abre `/checkout/{sellerAccountId}` sin sesión iniciada, ENTONCES EL SISTEMA redirigirá a `/auth?return_to=/checkout/{sellerAccountId}`.
- RF-3: CUANDO el visitante completa la autenticación tras ser redirigido desde `/checkout/{sellerAccountId}`, EL SISTEMA volverá a `/checkout/{sellerAccountId}`.
- RF-4: MIENTRAS el comprador está en `/checkout/{sellerAccountId}`, EL SISTEMA mostrará un resumen con los productos, cantidades y totales del carrito de esa tienda.
- RF-5: DONDE el carrito de la tienda contenga productos en monedas distintas, EL SISTEMA mostrará los totales separados por moneda en el resumen del checkout sin convertir monedas.
- RF-6: SI se abre `/checkout/{sellerAccountId}` sin carrito vigente para esa tienda, ENTONCES EL SISTEMA mostrará un estado vacío sin permitir crear el pedido.
- RF-7: EL SISTEMA ofrecerá en el checkout la lista de direcciones guardadas de la cuenta obtenida de `GET /accounts/addresses`.
- RF-8: CUANDO el comprador selecciona una dirección guardada, EL SISTEMA la marcará como dirección de entrega del pedido.
- RF-9: EL SISTEMA ofrecerá cargar una dirección nueva inline con los campos `label` opcional, `street`, `number`, `locality`, `postalCode` y `province`.
- RF-10: CUANDO el comprador elige cargar una dirección nueva, EL SISTEMA permitirá completar los campos de la dirección nueva sin salir de la pantalla de checkout.
- RF-11: CUANDO el comprador envía el checkout con una dirección nueva completa, EL SISTEMA creará la dirección en la cuenta mediante `POST /accounts/addresses` usando el nombre ingresado como `label` opcional.
- RF-12: CUANDO la dirección nueva se crea en la cuenta, EL SISTEMA la conservará guardada para futuras compras y la mostrará en próximas aperturas del checkout obtenida de `GET /accounts/addresses`.
- RF-13: EL SISTEMA ofrecerá un campo de observaciones opcional para el pedido y no lo enviará a la dirección de la cuenta.
- RF-14: CUANDO el comprador pulsa «Enviar a WhatsApp», EL SISTEMA creará el pedido mediante `POST /orders/purchases` con `tenantId` de la tienda, los `items` del carrito con `productId` y `quantity`, la `deliveryAddress` elegida o creada y `deliveryNotes` cuando haya observaciones.
- RF-15: CUANDO el comprador crea un pedido desde un carrito con productos en monedas distintas, EL SISTEMA creará un único pedido con todos los ítems y el pedido expondrá totales separados por moneda.
- RF-16: SI el comprador pulsa «Enviar a WhatsApp» sin dirección seleccionada ni dirección nueva completa, ENTONCES EL SISTEMA impedirá el envío e indicará en español los campos faltantes.
- RF-17: MIENTRAS la creación del pedido está en curso, EL SISTEMA impedirá envíos duplicados y mostrará el estado en curso.
- RF-18: CUANDO la creación del pedido se completa con éxito, EL SISTEMA eliminará SOLO el carrito de la tienda del pedido y conservará intactos los carritos de otras tiendas.
- RF-19: CUANDO la creación del pedido se completa con éxito, EL SISTEMA navegará a `/pedidos/{orderId}` del pedido creado.
- RF-20: SI la creación del pedido falla, ENTONCES EL SISTEMA mostrará un mensaje de error en español y conservará los datos ingresados para reintentar.
- RF-21: EL SISTEMA no mostrará la sección «Compras realizadas» en el menú lateral cuando no hay sesión iniciada.
- RF-22: EL SISTEMA mostrará la sección «Compras realizadas» en el menú del storefront para visitantes con sesión iniciada.
- RF-23: CUANDO el visitante con sesión activa «Compras realizadas», EL SISTEMA navegará a `/compras`.
- RF-24: SI se abre `/compras` sin sesión iniciada, ENTONCES EL SISTEMA redirigirá a `/auth?return_to=/compras`.
- RF-25: CUANDO el visitante completa la autenticación tras ser redirigido desde `/compras`, EL SISTEMA volverá a `/compras`.
- RF-26: EL SISTEMA mostrará en `/compras` el listado de compras del comprador autenticado obtenido de `GET /orders/purchases`.
- RF-27: EL SISTEMA mostrará en cada compra del listado un mini detalle con número de pedido, fecha, tienda, resumen de ítems y totales con moneda.
- RF-28: DONDE una compra del listado tenga ítems en monedas distintas, EL SISTEMA mostrará los totales separados por moneda.
- RF-29: EL SISTEMA mostrará en cada compra del listado la pill del estado actual con la etiqueta y el color correspondientes al estado.
- RF-30: CUANDO el comprador selecciona una compra del listado, EL SISTEMA navegará a `/pedidos/{orderId}` de esa compra.
- RF-31: MIENTRAS el listado de compras está vacío, EL SISTEMA mostrará un estado vacío en español.
- RF-32: MIENTRAS el listado de compras está cargando, EL SISTEMA mostrará un estado de carga.
- RF-33: SI la consulta del listado de compras falla, ENTONCES EL SISTEMA mostrará un mensaje de error en español con opción de reintentar.
- RF-34: EL SISTEMA expondrá la ruta `/pedidos/{orderId}` como pantalla compartida del pedido.
- RF-35: SI no hay sesión iniciada al abrir `/pedidos/{orderId}`, ENTONCES EL SISTEMA redirigirá a `/auth?return_to=/pedidos/{orderId}`.
- RF-36: CUANDO el visitante completa la autenticación tras ser redirigido desde `/pedidos/{orderId}`, EL SISTEMA volverá a `/pedidos/{orderId}`.
- RF-37: EL SISTEMA obtendrá el detalle del pedido mediante `GET /orders/purchases/{orderId}`.
- RF-38: EL SISTEMA mostrará en la pantalla del pedido el número de pedido, la fecha y hora, los ítems con cantidades y los totales.
- RF-39: DONDE el pedido tenga ítems en monedas distintas, EL SISTEMA mostrará los totales separados por moneda en el detalle.
- RF-40: EL SISTEMA mostrará en la pantalla del pedido la dirección de entrega y las observaciones cuando existan.
- RF-41: EL SISTEMA reconocerá los estados `PLACED`, `PREPARING`, `SHIPPED` y `RECEIVED` del pedido.
- RF-42: EL SISTEMA mostrará el timeline de los cuatro hitos «Pedido realizado» (`PLACED`), «En preparación» (`PREPARING`), «Enviado» (`SHIPPED`) y «Recibido» (`RECEIVED`) según `timeline: [{eventType, occurredAt, actorRole}]` devuelto por el detalle.
- RF-43: EL SISTEMA mostrará los hitos alcanzados del timeline con fecha y hora y actor, y los hitos pendientes atenuados.
- RF-44: EL SISTEMA mostrará la línea completa de los cuatro hitos del timeline tanto al comprador como al vendedor.
- RF-45: EL SISTEMA mostrará la pill del estado actual con la etiqueta «Pedido realizado» en celeste para `PLACED`.
- RF-46: EL SISTEMA mostrará la pill del estado actual con la etiqueta «En preparación» en amarillo para `PREPARING`.
- RF-47: EL SISTEMA mostrará la pill del estado actual con la etiqueta «Enviado» en verde para `SHIPPED`.
- RF-48: EL SISTEMA mostrará la pill del estado actual con la etiqueta «Recibido» en negro para `RECEIVED`.
- RF-49: EL SISTEMA garantizará que las pills mantengan un contraste de texto de al menos 4.5:1 con independencia del tema de la tienda.
- RF-50: EL SISTEMA mostrará el flyer de exclusividad como banner visible sobre las acciones con un icono de candado o información y sin imagen externa.
- RF-51: DONDE el rol del visitante sea comprador, EL SISTEMA mostrará en el flyer el texto fijo «Solo el vendedor puede realizar esta acción».
- RF-52: DONDE el rol del visitante sea vendedor, EL SISTEMA mostrará en el flyer el texto fijo «Solo el comprador puede confirmar la recepción».
- RF-53: EL SISTEMA habilitará las acciones de la pantalla del pedido según la lista `permissions` devuelta por el detalle.
- RF-54: DONDE `permissions` incluye recibir y el estado es `SHIPPED`, EL SISTEMA mostrará la acción «Recibí el pedido».
- RF-55: CUANDO el comprador pulsa «Recibí el pedido», EL SISTEMA solicitará `POST /orders/purchases/{orderId}/receive` y actualizará la pantalla al estado `RECEIVED`.
- RF-56: DONDE `permissions` incluye aceptar y el estado es `PLACED`, EL SISTEMA mostrará la acción «Aceptar pedido».
- RF-57: CUANDO el vendedor pulsa «Aceptar pedido», EL SISTEMA solicitará `POST /orders/sales/{orderId}/accept` y actualizará la pantalla al estado `PREPARING`.
- RF-58: DONDE `permissions` incluye editar ítems y el estado es `PREPARING`, EL SISTEMA permitirá editar cantidades, agregar productos y quitar productos del pedido.
- RF-59: EL SISTEMA exigirá que las cantidades de los ítems del pedido sean números enteros mayores o iguales que 1.
- RF-60: EL SISTEMA permitirá quitar un ítem del pedido solo si queda al menos otro ítem y no permitirá dejar el pedido vacío.
- RF-61: EL SISTEMA impedirá duplicar productos en el pedido.
- RF-62: EL SISTEMA no permitirá editar precios de los productos del pedido.
- RF-63: DONDE `permissions` incluye editar ítems y el estado es `PREPARING`, EL SISTEMA mostrará un botón separado «Guardar cambios».
- RF-64: CUANDO el vendedor pulsa «Guardar cambios», EL SISTEMA solicitará `PUT /orders/sales/{orderId}/items` con los ítems resultantes y actualizará los totales con la respuesta.
- RF-65: DONDE el estado es `PREPARING` y `permissions` incluye enviar, EL SISTEMA mostrará la acción «Enviar pedido».
- RF-66: CUANDO el vendedor pulsa «Enviar pedido», EL SISTEMA solicitará confirmación previa antes de solicitar `POST /orders/sales/{orderId}/ship`.
- RF-67: MIENTRAS existan cambios de ítems sin guardar en `PREPARING`, EL SISTEMA deshabilitará la acción «Enviar pedido».
- RF-68: CUANDO el vendedor confirma el envío, EL SISTEMA solicitará `POST /orders/sales/{orderId}/ship` y actualizará la pantalla al estado `SHIPPED`.
- RF-69: DONDE `permissions` incluye agregar productos y el estado es `PREPARING`, EL SISTEMA abrirá un selector con buscador sobre la API pública de publicaciones del vendedor usando `sellerAccountId` y `name`, mostrando precio y stock.
- RF-70: CUANDO el vendedor selecciona un producto del buscador, EL SISTEMA lo agregará al pedido con cantidad entera mayor o igual que 1, sin duplicar productos y sin permitir editar el precio.
- RF-71: EL SISTEMA no mostrará acciones de vendedor cuando el estado del pedido sea `SHIPPED` o `RECEIVED`.
- RF-72: EL SISTEMA no mostrará acciones de comprador cuando el estado del pedido sea `PLACED`, `PREPARING` o `RECEIVED`.
- RF-73: SI el pedido no existe o la cuenta autenticada no está autorizada, ENTONCES EL SISTEMA mostrará un estado de error en español sin acciones.
- RF-74: MIENTRAS el detalle del pedido está cargando, EL SISTEMA mostrará un estado de carga.
- RF-75: SI una acción del pedido falla, ENTONCES EL SISTEMA mostrará un mensaje de error en español y conservará el estado visible para reintentar.
- RF-76: MIENTRAS una acción del pedido está en curso, EL SISTEMA impedirá envíos duplicados y mostrará el estado en curso.
- RF-77: CUANDO una acción del pedido se completa con éxito, EL SISTEMA actualizará el detalle con estado, timeline, ítems y totales vigentes.
- RF-78: EL SISTEMA no enviará mensajes reales por WhatsApp ni correo electrónico desde el navegador y solo creará el pedido.

## Requisitos no funcionales
- Todos los textos de interfaz estarán en español, incluidos formularios, acciones, estados de carga, vacíos, errores, confirmaciones y nombres accesibles.
- Las fechas y horas se mostrarán en español con la zona local del navegador.
- La interfaz será responsive desde 320 px y usable en escritorio.
- Las pantallas usarán HTML semántico, etiquetas asociadas a cada campo del formulario, navegación por teclado, foco visible y anuncio accesible de errores y estados.
- Los controles accionables tendrán un área de interacción de al menos 44 px.
- Las pills de estado tendrán etiqueta y color propios con contraste de texto de al menos 4.5:1, sin heredar el tema de la tienda.
- Se conservará el lenguaje visual actual del storefront y el tema de la tienda cuando el contexto de tienda esté disponible.
- Las llamadas a cuenta y pedidos usarán las cookies compartidas de sesión con `credentials: 'include'` y el token CSRF existente.
- El checkout no convertirá monedas y mostrará los totales separados por moneda en resumen, detalle y listados.
- El flyer de exclusividad usará un icono de candado o información y no cargará imágenes externas.
- El buscador de productos del vendedor usará la API pública de publicaciones y mostrará estado de carga, vacío y error.
- El storefront solo consumirá los contratos públicos indicados en esta spec y los ya utilizados por el carrito y la cuenta; no se acoplará a tablas ni detalles internos.
- No se expondrá lógica de servidor, secretos ni telemetría en el navegador.
- La interfaz mostrará estados de carga, vacío y error en cada consulta o acción contra `fes-account-api`, `fes-catalog-api` y `fes-order-api`.
- Las nuevas pantallas se integrarán en la SPA sin cambiar el título de la pestaña ni el favicon del navegador.

## Casos límite
- Abrir `/checkout/{sellerAccountId}` sin sesión: redirección a `/auth?return_to=/checkout/{sellerAccountId}` y vuelta al checkout tras autenticarse (RF-2, RF-3).
- Abrir `/compras` sin sesión: redirección a `/auth?return_to=/compras` y vuelta a compras tras autenticarse (RF-24, RF-25).
- Abrir `/checkout/{sellerAccountId}` sin carrito vigente de esa tienda: se muestra estado vacío y no se puede crear pedido (RF-6).
- Comprador sin direcciones guardadas: el checkout ofrece solo la carga de dirección nueva inline (RF-7, RF-9).
- Envío del checkout con dirección incompleta o sin dirección seleccionada: se bloquea e indica los campos faltantes en español (RF-16).
- Dirección nueva con `label` vacío u omitido: se crea la dirección mediante `POST /accounts/addresses` sin `label` y el pedido recibe su snapshot (RF-11).
- Dirección nueva creada con éxito: queda guardada en la cuenta y aparece en futuras aperturas del checkout (RF-12).
- Observaciones del checkout: van a `deliveryNotes` del pedido y nunca a la dirección de la cuenta (RF-13, RF-14).
- Creación de pedido exitosa: se elimina solo el carrito de esa tienda, los carritos de otras tiendas quedan intactos y se navega a `/pedidos/{orderId}` (RF-18, RF-19).
- Carrito con productos en monedas distintas: se permite el checkout, se muestra totales separados por moneda y se crea un solo pedido con ítems de varias monedas sin bloqueo ni conversión (RF-5, RF-15, RF-28, RF-39).
- Creación de pedido fallida: mensaje de error en español y datos conservados para reintentar (RF-20).
- Doble pulsación de «Enviar a WhatsApp» o de una acción del pedido con una operación en curso: se evita el envío duplicado (RF-17, RF-76).
- Menú lateral sin sesión: no muestra «Compras realizadas»; con sesión la muestra y navega a `/compras` (RF-21 a RF-23).
- Listado de compras vacío: estado vacío en español (RF-31).
- Listado de compras con error de red o del servicio: mensaje de error con reintento (RF-33).
- Apertura de `/pedidos/{orderId}` sin sesión: redirección a `/auth?return_to=/pedidos/{orderId}` y vuelta al pedido tras autenticarse (RF-35, RF-36).
- Pedido inexistente o cuenta autenticada sin permiso para verlo: estado de error sin acciones (RF-73).
- Comprador en `PLACED` o `PREPARING`: sin acciones disponibles y flyer con «Solo el vendedor puede realizar esta acción» (RF-51, RF-72).
- Comprador en `SHIPPED`: ve «Recibí el pedido» si `permissions` lo incluye; al confirmar pasa a `RECEIVED` y deja de tener acciones (RF-54, RF-55, RF-72).
- Comprador en `RECEIVED`: sin acciones disponibles (RF-72).
- Vendedor en `PLACED`: ve «Aceptar pedido» si `permissions` lo incluye; al aceptar pasa a `PREPARING` (RF-56, RF-57).
- Vendedor en `PREPARING`: edita cantidades, agrega o quita productos, guarda cambios con botón separado y ve «Enviar pedido» deshabilitado si hay cambios sin guardar; el envío pide confirmación y pasa a `SHIPPED` (RF-58 a RF-68).
- Vendedor con cambios sin guardar en `PREPARING`: «Enviar pedido» está deshabilitado; cancelar la confirmación de envío conserva el estado `PREPARING` (RF-66, RF-67).
- Cantidad editada menor que 1 o no entera: se rechaza y se indica el error en español (RF-59).
- Intento de quitar el último ítem del pedido: se bloquea para no dejar el pedido vacío (RF-60).
- Producto ya presente en el pedido: no se duplica en una nueva línea (RF-61).
- Precio de ítem del pedido: no es editable por el vendedor (RF-62).
- Buscador de productos del vendedor sin resultados, cargando o con error: muestra estado vacío, de carga o error en español (RF-69, Requisitos no funcionales).
- Vendedor en `SHIPPED` o `RECEIVED`: sin acciones disponibles y flyer con «Solo el comprador puede confirmar la recepción» (RF-52, RF-71).
- Acción de pedido rechazada por estado o permisos: mensaje de error en español y posibilidad de reintentar (RF-75).
- Timeline con hitos alcanzados y pendientes: los alcanzados muestran fecha, hora y actor; los pendientes se ven atenuados; ambos roles ven los cuatro hitos (RF-42 a RF-44).
- Flyer de exclusividad: banner sobre las acciones con icono de candado o información, sin imagen externa y con texto fijo según rol (RF-50 a RF-52).
- Pedido con observaciones vacías u omitidas: no se muestran observaciones y `deliveryNotes` no se envía (RF-13, RF-14, RF-40).
- Contenido largo de nombre de producto, dirección, tienda u observaciones en 320 px: se ajusta sin desbordar horizontalmente (Requisitos no funcionales).

## Fuera de alcance
- Enviar el mensaje real por WhatsApp o correo electrónico ni integrar WhatsApp Cloud API; eso pertenece a `fes-notifications-api` según el método de contacto configurado en `shop_specs`.
- Validar stock o precios, persistir pedidos, calcular totales definitivos o mantener el timeline; eso pertenece a `fes-order-api` y `fes-catalog-api`.
- Sincronizar `fes-order-api` para admitir totales separados por moneda; pertenece a ese repositorio.
- Convertir monedas o bloquear checkouts con monedas mixtas.
- Administrar direcciones de cuenta fuera de la creación inline del checkout; la gestión completa pertenece a `fes-account-api` y otros flujos.
- Editar precios de productos desde la pantalla del pedido.
- Implementar la sección «Ventas realizadas» ni el detalle de ventas del panel; eso pertenece a `fes-panel-web` y `fes-panel-api`.
- Modificar o implementar `fes-client-web` fuera de las pantallas de checkout, compras realizadas y pedido compartido descritas aquí.
- Implementar o modificar `fes-account-api`, `fes-order-api`, `fes-catalog-api`, `fes-notifications-api`, `fes-panel-api`, `fes-panel-web`, `fes-payment-api`, `fes-analytics-api` ni `fes-infra`.
- Procesar pagos, reservar stock desde el navegador o integrar pasarelas de pago.
- Rediseñar el lenguaje visual del storefront, el header, el menú o el carrito.
- Cambiar el título de la pestaña o el favicon del navegador.
- Implementar autenticación, Keycloak u otros métodos distintos a la redirección a `/auth` definida en la spec 009.
- Sincronizar el carrito o las compras entre dispositivos o pestañas.
- Usar imágenes externas en el flyer de exclusividad.

## Criterios de finalización
- Todos los RF verificables están implementados y cubiertos por sus comprobaciones.
- Demostración manual: el botón «Continuar la compra» del carrito navega a `/checkout/{sellerAccountId}`; sin sesión redirige a `/auth?return_to=/checkout/{sellerAccountId}` y vuelve al destino; el checkout muestra productos, cantidades y totales por moneda del carrito de esa tienda y su estado vacío cuando no hay carrito.
- Demostración manual: en el checkout se listan las direcciones guardadas, se puede seleccionar una, cargar una nueva inline con `label` opcional, `street`, `number`, `locality`, `postalCode` y `province` que se guarda en la cuenta con `POST /accounts/addresses` y reaparece en futuras aperturas, y agregar observaciones opcionales que solo van al pedido; un envío con dirección incompleta se bloquea con mensaje en español.
- Demostración manual: «Enviar a WhatsApp» crea un único pedido con el contrato indicado, elimina solo el carrito de esa tienda y navega a `/pedidos/{orderId}`; un fallo muestra error y conserva los datos; un carrito con monedas mixtas se envía sin bloqueo y muestra totales separados por moneda.
- Demostración manual: «Compras realizadas» no aparece en el menú sin sesión; con sesión aparece, navega a `/compras`, lista las compras con mini detalle, totales por moneda, pill y acceso a `/pedidos/{orderId}`; sin sesión `/compras` redirige a `/auth?return_to=/compras` y vuelve; el listado vacío y el error se muestran en español.
- Demostración manual: abrir `/pedidos/{orderId}` sin sesión redirige a `/auth?return_to=/pedidos/{orderId}` y vuelve al pedido tras iniciar sesión; con sesión muestra número de pedido, fecha y hora, ítems, totales por moneda, dirección, observaciones, timeline de cuatro hitos con fechas, horas y actores, hitos pendientes atenuados, pill, flyer de exclusividad y acciones según `permissions`.
- Demostración manual: las pills usan las etiquetas y colores acordados (`PLACED` celeste, `PREPARING` amarillo, `SHIPPED` verde, `RECEIVED` negro) con contraste de al menos 4.5:1 independiente del tema de la tienda.
- Demostración manual: el comprador ve «Recibí el pedido» solo en `SHIPPED` cuando `permissions` lo incluye y al confirmar el pedido pasa a `RECEIVED`; el vendedor ve «Aceptar pedido» en `PLACED`, y en `PREPARING` edita cantidades enteras mayores o iguales que 1, agrega productos buscando en su catálogo público con precio y stock, quita ítems sin dejar el pedido vacío ni duplicar productos, guarda cambios con botón separado que actualiza totales y envía con confirmación previa deshabilitada si hay cambios sin guardar; no hay acciones de vendedor en `SHIPPED` ni `RECEIVED` ni de comprador en `PLACED`, `PREPARING` o `RECEIVED`.
- Demostración manual: el flyer se muestra sobre las acciones con icono de candado o información, sin imagen externa, con «Solo el vendedor puede realizar esta acción» para comprador y «Solo el comprador puede confirmar la recepción» para vendedor.
- Comprobación de accesibilidad y responsive en 320 px y escritorio: formularios etiquetados, teclado, foco visible, errores anunciados, estados accesibles y áreas de interacción de al menos 44 px.
- Comprobación de alcance: no se envían mensajes reales de WhatsApp ni correo desde el navegador, no se validan stock o precios en el navegador, no se convierten monedas, no se administran direcciones fuera de la creación inline y no se implementan pantallas del panel; las llamadas usan cookies de sesión y CSRF existentes.

## Decisiones resueltas
- Carrito tras crear pedido: al crear el pedido con éxito se elimina SOLO el carrito de la tienda del pedido; los carritos de otras tiendas quedan intactos.
- Rutas sin sesión: la sección «Compras realizadas» del menú lateral NO debe ser visible si no hay sesión. Si se entra por URL directa a `/checkout/:sellerAccountId` o `/compras` sin sesión, redirige a `/auth?return_to=<ruta original>` y vuelve al destino tras iniciar sesión, igual que `/pedidos/:orderId`.
- Dirección inline: la dirección nueva del checkout se crea con `POST /accounts/addresses` usando el nombre como `label` opcional, queda guardada en la cuenta para futuras compras y el pedido recibe su snapshot. Campos: `label` opcional, `street`, `number`, `locality`, `postalCode`, `province`; observaciones de entrega opcionales van al pedido, no a la dirección.
- Monedas: un carrito de tienda puede mezclar monedas; se permite el checkout y se crea UN SOLO pedido con ítems de varias monedas que expone totales separados por moneda. Se muestran totales por moneda en resumen, detalle y listados; el checkout no convierte monedas.
- Agregar productos en edición del vendedor en `PREPARING`: abrir selector/buscador sobre la API pública de publicaciones del vendedor (`sellerAccountId` + `name`), mostrando precio y stock, y agregar al pedido los seleccionados. El vendedor no puede editar precios.
- Flyer de exclusividad: banner visible sobre las acciones con icono de candado/información y texto fijo según rol: «Solo el vendedor puede realizar esta acción» o «Solo el comprador puede confirmar la recepción»; sin imagen externa.
- Reglas correlacionadas de la pantalla compartida: en `PREPARING` el vendedor edita cantidades/agrega/quita productos con botón separado «Guardar cambios» (`PUT /orders/sales/{orderId}/items`) y totales actualizados con la respuesta; «Enviar pedido» (`POST /orders/sales/{orderId}/ship`) pide confirmación previa y se deshabilita si hay cambios sin guardar; cantidades enteras mayores o iguales que 1; quitar un ítem solo si queda al menos otro; no se puede dejar el pedido vacío; no se duplican productos; los precios no son editables; timeline de cuatro hitos con fecha/hora y actor, pendientes atenuados y línea completa para ambos roles; detalle con `permissions` como lista de acciones y `timeline: [{eventType, occurredAt, actorRole}]`; estados `PLACED`/`PREPARING`/`SHIPPED`/`RECEIVED`; `/pedidos/:orderId` exige login y vuelve tras autenticarse; pills con contraste independiente del tema; el envío real de notificaciones lo hace `fes-notifications-api` según el método de contacto configurado en `shop_specs`.

## Dudas abiertas
Ninguna.
