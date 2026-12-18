# Spec 006 — Categorías en el catálogo de la tienda y en el detalle

## Contexto y objetivo
Hoy el catálogo de la tienda de un vendedor muestra todas sus publicaciones en una única grilla y el detalle de una publicación no indica a qué categoría pertenece. Este corte agrupa los productos de la página actual del catálogo de la tienda del vendedor por categoría, ubica los productos sin categoría bajo «Sin categoria» y agrega una pill con el nombre de la categoría en el detalle de storefront y en el detalle de la tienda del vendedor cuando la publicación pertenece a una categoría. El objetivo es que el visitante reconozca de un vistazo cómo se organiza el surtido de un vendedor y a qué categoría pertenece un producto, sin alterar la paginación existente ni el catálogo general. Esta spec amplía la grilla de la spec 002 y las vistas de detalle de las specs 003, 004 y 005.

## Usuarios / actores
- Visitante anónimo de la tienda.
- Visitante con sesión de cuenta iniciada.
- Vendedor que organiza sus publicaciones en categorías fuera de este repositorio.

## Historias de usuario
- H1: Como visitante quiero ver los productos del catálogo de una tienda agrupados por categoría para recorrer más rápido el surtido del vendedor.
- H2: Como visitante quiero que los productos sin categoría se muestren bajo «Sin categoria» para no perderlos ni confundirlos con los categorizados.
- H3: Como visitante quiero ver una pill con la categoría en el detalle de una publicación para saber a qué categoría pertenece.
- H4: Como visitante quiero que la agrupación respete la página actual y la paginación existente para seguir recorriendo el catálogo de la misma forma.
- H5: Como visitante quiero que el catálogo general no se agrupe para conservar el aspecto y el recorrido habitual del storefront.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO el visitante abre el catálogo de una tienda del vendedor, EL SISTEMA mostrará los productos de la página actual agrupados por categoría.
- RF-2: MIENTRAS el visitante navega el catálogo general del storefront, EL SISTEMA no agrupará los productos por categoría.
- RF-3: EL SISTEMA agrupará solo los productos de la página actual del catálogo de la tienda, sin unir productos de otras páginas.
- RF-4: EL SISTEMA conservará la paginación y el tamaño de página existentes del catálogo de la tienda de modo que el total de páginas siga calculándose sobre el total de productos de la tienda.
- RF-5: DONDE un producto no tenga categoría, EL SISTEMA lo mostrará dentro del grupo «Sin categoria».
- RF-6: EL SISTEMA mostrará cada grupo con un encabezado que indique el nombre de la categoría, o «Sin categoria» para los productos sin categoría.
- RF-7: EL SISTEMA mostrará dentro de cada grupo los productos que pertenecen a ese grupo con las mismas tarjetas del catálogo de la tienda.
- RF-8: EL SISTEMA conservará dentro de cada grupo el orden de los productos recibido para la página actual.
- RF-9: EL SISTEMA mostrará el grupo «Sin categoria» cuando la página actual contenga al menos un producto sin categoría.
- RF-10: EL SISTEMA no mostrará grupos vacíos.
- RF-11: CUANDO el visitante busca dentro de la tienda del vendedor, EL SISTEMA mostrará los productos de la página actual agrupados por categoría de forma consistente con el catálogo de la tienda.
- RF-12: CUANDO el visitante activa una tarjeta de un grupo, EL SISTEMA abrirá el detalle de esa publicación de forma consistente con el catálogo de la tienda.
- RF-13: MIENTRAS la grilla del catálogo de la tienda está en carga, vacío o error, EL SISTEMA mantendrá los estados existentes sin mostrar grupos.
- RF-14: DONDE la publicación tenga categoría en el detalle de storefront, EL SISTEMA mostrará una pill con el nombre de la categoría.
- RF-15: DONDE la publicación tenga categoría en el detalle de la tienda del vendedor, EL SISTEMA mostrará una pill con el nombre de la categoría.
- RF-16: SI la publicación no tiene categoría, ENTONCES EL SISTEMA no mostrará la pill de categoría en ninguna de las vistas de detalle.
- RF-17: EL SISTEMA mostrará la pill de categoría con el mismo texto y la misma apariencia en el detalle de storefront y en el detalle de la tienda del vendedor.
- RF-18: EL SISTEMA mostrará en la pill exactamente el nombre de la categoría recibido para la publicación.
- RF-19: EL SISTEMA usará la categoría que entrega la lectura pública de publicaciones como único origen para agrupar productos y mostrar la pill.
- RF-20: EL SISTEMA mantendrá la pill de categoría dentro del contenido de la publicación sin reemplazar ni ocultar el resto de los datos del detalle.
- RF-21: EL SISTEMA no mostrará la categoría en las tarjetas de la grilla fuera del encabezado del grupo al que pertenecen.
- RF-22: EL SISTEMA mostrará cada grupo de categoría como una sección colapsable abierta por defecto.
- RF-23: CUANDO el visitante active el control de un grupo, EL SISTEMA alternará ese grupo entre expandido y colapsado.
- RF-24: EL SISTEMA ordenará los grupos de categoría alfabéticamente de forma ascendente ignorando mayúsculas y mostrará el grupo «Sin categoria» al final.
- RF-25: EL SISTEMA mostrará la pill de categoría debajo del nombre del producto y antes del precio en el detalle.

## Requisitos no funcionales
- Textos de interfaz en español; el grupo de productos sin categoría usa exactamente «Sin categoria».
- La agrupación y la pill son usables y legibles en anchos desde 320 px y en escritorio.
- Los encabezados de grupo usan HTML semántico, son navegables con teclado de forma consistente con el catálogo y el foco visible en las tarjetas se conserva.
- El control para expandir o colapsar cada grupo es navegable con teclado y expone su estado expandido o colapsado.
- La pill de categoría tiene una etiqueta accesible y no rompe el layout de la página de detalle desde 320 px.
- Se conserva el aspecto de escaparate de comercio electrónico / catálogo digital, amigable, moderno y eficiente, con el lenguaje visual existente y sin rediseño general.
- Al navegar, buscar, cambiar de página o de tamaño de página, la vista actualiza el contenido sin recargar el documento completo.
- No se expone lógica de servidor ni secretos en la tienda; solo se consumen los contratos públicos del catálogo.
- La agrupación y la pill no cambian el título de la pestaña ni el favicon del navegador.

## Casos límite
- Página del catálogo de la tienda con todos los productos sin categoría: se muestra solo el grupo «Sin categoria» (RF-5, RF-6 y RF-9).
- Página del catálogo de la tienda con todos los productos categorizados: no se muestra el grupo «Sin categoria» (RF-9).
- Página del catálogo de la tienda sin productos: se mantiene el estado vacío existente y no se muestran grupos (RF-13).
- Búsqueda dentro de la tienda sin coincidencias: se mantiene el estado vacío existente y no se muestran grupos (RF-11 y RF-13).
- Misma categoría presente en páginas distintas: cada página muestra solo los productos de su página bajo esa categoría, sin unirlos con los de otras páginas (RF-3).
- Producto sin categoría en el detalle: no se muestra la pill (RF-16).
- Nombre de categoría largo en la pill o en el encabezado de grupo: el texto se ajusta sin desbordar el ancho desde 320 px (Requisitos no funcionales).
- Navegación del catálogo general: no se muestran grupos por categoría (RF-2).
- Cambio de página o de tamaño de página en el catálogo de la tienda: la agrupación se recalcula sobre los productos de la nueva página (RF-3 y RF-4).
- Recarga o compartición de la URL de una página del catálogo de la tienda: reproduce la misma página con sus productos agrupados (RF-1 y RF-4).
- Recarga o compartición de la URL del detalle de una publicación con categoría: reproduce la pill con el nombre de la categoría (RF-14, RF-15 y RF-18).
- Grupos con categorías en la página actual: se muestran todos abiertos por defecto en orden alfabético ascendente y «Sin categoria» al final (RF-22 y RF-24).
- Visitante colapsa y vuelve a expandir un grupo: el grupo conserva sus productos y el resto de grupos no cambia (RF-23).
- Detalle con categoría: la pill aparece debajo del nombre del producto y antes del precio (RF-25).

## Fuera de alcance
- Crear, editar, eliminar o gestionar categorías (responsabilidad de `fes-panel-web`, `fes-panel-api` y `fes-catalog-api`).
- Crear, editar o eliminar publicaciones y asignarles categorías desde el storefront.
- Modificar `fes-catalog-api`, `fes-panel-web`, `fes-panel-api`, `fes-account-api` o `fes-infra`.
- Agrupar por categoría el catálogo general del storefront.
- Filtrar, buscar, ordenar o navegar por categoría.
- Crear páginas de categoría o listados propios de una categoría.
- Mostrar la categoría en las tarjetas de la grilla fuera del encabezado del grupo.
- Cambiar el orden de las categorías o de los productos dentro de un grupo.
- Rediseño general del storefront, del header, de las tarjetas, del detalle o del lenguaje visual.
- Cambiar el título de la pestaña o el favicon del navegador.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Autenticación, Keycloak u otros flujos de negocio no descritos en esta spec.
- Actualización automática en vivo cuando cambian las categorías o las publicaciones.

## Criterios de finalización
- Todos los RF verificables están cubiertos y pasan sus comprobaciones.
- Demostración manual: en el catálogo de una tienda los productos de la página actual aparecen agrupados por categoría con un encabezado por grupo; los productos sin categoría aparecen bajo «Sin categoria»; el catálogo general no se agrupa.
- Comprobación de paginación: el total de páginas y los controles de paginación no cambian; cambiar de página o de tamaño de página agrupa los productos de la nueva página; buscar dentro de la tienda conserva la agrupación.
- Comprobación de detalle: la pill con el nombre de la categoría aparece en el detalle de storefront y en el detalle de la tienda del vendedor cuando la publicación tiene categoría, y no aparece cuando la categoría es nula.
- Comprobación de estados: se mantienen los estados de carga, vacío y error existentes del catálogo de la tienda sin mostrar grupos.
- Comprobación en tamaño móvil (desde 320 px) y escritorio de la vista afectada, con navegación por teclado y foco visible.
- Comprobación de alcance: la agrupación no se aplica fuera del catálogo de la tienda y la categoría no se muestra en las tarjetas fuera del encabezado del grupo.
- Comprobación de grupos: cada grupo inicia abierto, se puede colapsar y expandir, las categorías se ordenan alfabéticamente ignorando mayúsculas y «Sin categoria» queda al final.
- Comprobación de posición de la pill: aparece debajo del nombre del producto y antes del precio en ambas vistas de detalle.

## Decisiones resueltas
- La agrupación por categoría se aplica solo cuando el catálogo tiene `sellerAccountId`; el catálogo general no se agrupa (RF-1 y RF-2).
- La agrupación se realiza sobre los productos de la página actual y conserva la paginación existente (RF-3 y RF-4).
- Los productos con categoría nula se muestran bajo «Sin categoria» (RF-5, RF-6 y RF-9).
- La pill de categoría aparece en el detalle de storefront y en el detalle de la tienda del vendedor solo cuando la categoría no es nula (RF-14, RF-15 y RF-16).
- La categoría se consume desde la lectura pública de publicaciones de `fes-catalog-api` (RF-19).
- Cada grupo de categoría es una sección colapsable abierta por defecto (RF-22 y RF-23).
- Los grupos se ordenan alfabéticamente de forma ascendente ignorando mayúsculas, con «Sin categoria» al final (RF-24).
- La pill de categoría se muestra debajo del nombre del producto y antes del precio (RF-25).

## Dudas abiertas
Ninguna.
