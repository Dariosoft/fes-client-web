# Spec 005 — Tema, logo y contexto de tienda en el storefront

## Contexto y objetivo
Hoy el storefront muestra el nombre de la tienda en su catálogo, pero conserva el mismo aspecto visual para todas las tiendas y pierde el contexto de tienda al abrir el detalle de una publicación. Este corte aplica el tema y el logo configurados por el vendedor solo cuando el visitante navega el catálogo de una tienda o el detalle de uno de sus productos, muestra la descripción de la tienda al pie de su catálogo y conserva el contexto de tienda en el detalle mediante el buscador y la acción de volver. Fuera de las rutas de tienda, el storefront mantiene los colores actuales. Esta spec reemplaza la decisión de la spec 004 de no mostrar la descripción de la tienda y amplía la navegación de detalle de la spec 003 con una ruta de detalle anidada por tienda.

## Usuarios / actores
- Visitante anónimo de una tienda.
- Visitante con sesión de cuenta iniciada.
- Vendedor que configuró el tema, el logo y la descripción de su tienda fuera de este repositorio.

## Historias de usuario
- H1: Como visitante quiero ver los colores de la tienda en su catálogo para reconocer la identidad visual del vendedor.
- H2: Como visitante quiero ver el logo de la tienda junto a su nombre en el header para saber en qué tienda estoy.
- H3: Como visitante quiero leer la descripción de la tienda al pie de su catálogo para conocer mejor al vendedor.
- H4: Como visitante quiero que el detalle de un producto abierto desde una tienda conserve el tema y el contexto de esa tienda.
- H5: Como visitante quiero seguir buscando dentro de la tienda desde el detalle para no perder el alcance de mi búsqueda.
- H6: Como visitante quiero que «Volver al catálogo» me devuelva al catálogo de la tienda con mi búsqueda, página y tamaño de página para continuar donde estaba.
- H7: Como visitante quiero que el catálogo global y el detalle global conserven el aspecto actual del storefront para no confundir la tienda con el catálogo general.
- H8: Como visitante quiero que el texto del tema de la tienda sea legible para poder leer y usar la página.
- H9: Como visitante quiero que una URL de tienda manipulada, vieja o inconsistente no me muestre una publicación de otra tienda con el tema equivocado.
- H10: Como visitante quiero que un fallo del tema o del logo no me deje sin poder usar la página de la tienda.
- H11: Como visitante que llega por un enlace directo al detalle quiero poder volver al catálogo de la tienda aunque no haya navegado antes por él.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO el visitante abre el catálogo de una tienda, EL SISTEMA aplicará el tema de esa tienda al header y a los bordes de los componentes de la página.
- RF-2: CUANDO el visitante abre el detalle de una publicación dentro de una tienda, EL SISTEMA aplicará el tema de esa tienda al header y a los bordes de los componentes de la página de detalle.
- RF-3: MIENTRAS el visitante navega por rutas fuera de una tienda, EL SISTEMA usará los colores actuales del storefront.
- RF-4: CUANDO el visitante pasa de una ruta de tienda a una ruta fuera de la tienda, EL SISTEMA restaurará los colores actuales del storefront.
- RF-5: EL SISTEMA aplicará `headerBackground` como color de fondo del header en las rutas de tienda.
- RF-6: EL SISTEMA aplicará `headerBorder` como color del borde inferior del header en las rutas de tienda.
- RF-7: EL SISTEMA aplicará `primary` a la marca y a los acentos primarios en las rutas de tienda.
- RF-8: EL SISTEMA aplicará `accent` a los botones y al checkbox en las rutas de tienda.
- RF-9: EL SISTEMA aplicará `componentBorder` a los bordes de tarjetas, inputs y botones en las rutas de tienda.
- RF-10: EL SISTEMA obtendrá el nombre, la descripción, los colores y el logo de la tienda desde el contrato público de tienda por su identificador público.
- RF-11: EL SISTEMA aplicará el tema de la tienda en el detalle anidado también cuando el visitante abra, recargue o comparta su URL directamente.
- RF-12: EL SISTEMA no aplicará el tema de una tienda en el catálogo global ni en el detalle global.
- RF-13: DONDE la tienda tenga logo, EL SISTEMA mostrará ese logo en el header junto al nombre de la tienda.
- RF-14: DONDE la tienda tenga logo, EL SISTEMA reemplazará con ese logo el SVG del header que acompaña al nombre de la tienda.
- RF-15: EL SISTEMA no usará el logo de la tienda como favicon ni cambiará el título de la pestaña del navegador.
- RF-16: DONDE la tienda no tenga logo, EL SISTEMA mantendrá el SVG actual del header junto al nombre de la tienda.
- RF-17: SI el logo de la tienda no se puede cargar, ENTONCES EL SISTEMA mantendrá el SVG actual del header y no interrumpirá la página.
- RF-18: DONDE el visitante esté en el catálogo de una tienda, EL SISTEMA mostrará la descripción de la tienda al pie del catálogo.
- RF-19: EL SISTEMA mostrará la descripción de la tienda centrada al pie del catálogo.
- RF-20: EL SISTEMA separará la descripción al pie del catálogo del contenido anterior mediante un divisor.
- RF-21: EL SISTEMA mostrará la descripción al pie del catálogo con un espaciado interior reducido.
- RF-22: DONDE la tienda no tenga descripción, EL SISTEMA no mostrará la sección de descripción al pie del catálogo.
- RF-23: EL SISTEMA no mostrará la descripción de la tienda en el detalle anidado.
- RF-24: EL SISTEMA no mostrará la descripción de la tienda en rutas fuera de la tienda.
- RF-25: EL SISTEMA expondrá el detalle dentro de una tienda en la ruta pública `/shop/:sellerAccountId/publication/:id`.
- RF-26: EL SISTEMA mantendrá el detalle global en la ruta pública `/publication/:id`.
- RF-27: CUANDO el visitante activa una tarjeta del catálogo de una tienda, EL SISTEMA abrirá el detalle anidado de esa publicación dentro de la ruta de esa tienda.
- RF-28: CUANDO el visitante activa una tarjeta del catálogo global, EL SISTEMA abrirá el detalle global de esa publicación.
- RF-29: CUANDO el visitante abre, recarga o comparte la URL de un detalle anidado de una publicación visible, EL SISTEMA mostrará el detalle de esa publicación con el contexto de esa tienda.
- RF-30: MIENTRAS el visitante está en el detalle anidado, EL SISTEMA mantendrá el nombre de la tienda como marca del header.
- RF-31: EL SISTEMA mostrará en el detalle anidado el mismo contenido de publicación del detalle global.
- RF-32: SI la URL del detalle anidado identifica una publicación no visible, ENTONCES EL SISTEMA mostrará el estado de publicación no encontrada dentro del contexto de la tienda.
- RF-33: DONDE el visitante esté en el detalle dentro de una tienda, EL SISTEMA mostrará junto al buscador la opción «buscar dentro de esta tienda».
- RF-34: EL SISTEMA mostrará la opción «buscar dentro de esta tienda» marcada por defecto al abrir el detalle anidado.
- RF-35: CUANDO el visitante envía una búsqueda con la opción marcada desde el detalle anidado, EL SISTEMA mostrará el catálogo de esa tienda con las publicaciones cuyo nombre coincide con el término.
- RF-36: CUANDO el visitante envía una búsqueda con la opción marcada desde el detalle anidado, EL SISTEMA conservará el `sellerAccountId` de esa tienda en la ruta del catálogo.
- RF-37: CUANDO el visitante envía una búsqueda con la opción desmarcada desde el detalle anidado, EL SISTEMA navegará al catálogo global y mostrará las publicaciones de todo el catálogo cuyo nombre coincide con el término.
- RF-38: EL SISTEMA no mostrará la opción «buscar dentro de esta tienda» en el detalle global.
- RF-39: EL SISTEMA aplicará el término del buscador desde el detalle anidado al presionar Enter o al activar la lupa, de forma consistente con el storefront.
- RF-40: SI el visitante envía el buscador desde el detalle anidado con el campo vacío o con solo espacios, ENTONCES EL SISTEMA mostrará el catálogo del alcance activo sin filtrar por nombre.
- RF-41: EL SISTEMA limitará el término del buscador desde el detalle anidado a un máximo de 100 caracteres antes de aplicarlo, de forma consistente con el storefront.
- RF-42: DONDE el visitante esté en el detalle anidado, EL SISTEMA ofrecerá la acción «Volver al catálogo».
- RF-43: CUANDO el visitante activa «Volver al catálogo» desde el detalle anidado, EL SISTEMA lo llevará al catálogo de esa tienda.
- RF-44: EL SISTEMA conservará en «Volver al catálogo» del detalle anidado el `sellerAccountId` de la tienda.
- RF-45: DONDE el visitante haya llegado al detalle anidado desde el catálogo de la tienda, EL SISTEMA conservará en «Volver al catálogo» el término de búsqueda, la página y el tamaño de página.
- RF-46: MIENTRAS el detalle anidado muestra carga, error o publicación no encontrada, EL SISTEMA mantendrá disponible la acción «Volver al catálogo» hacia el catálogo de esa tienda.
- RF-47: EL SISTEMA derivará el color de texto legible de cada color de fondo del tema mediante contraste WCAG.
- RF-48: DONDE el contraste de `primary` sobre `headerBackground` alcance 4.5:1, EL SISTEMA usará `primary` como color de la marca en el header.
- RF-49: DONDE el contraste de `primary` sobre `headerBackground` no alcance 4.5:1, EL SISTEMA usará el color de texto derivado por contraste como color de la marca en el header.
- RF-50: EL SISTEMA garantizará que el texto de la interfaz sobre `headerBackground`, `primary` y `accent` cumpla el contraste WCAG AA de 4.5:1 para texto normal.
- RF-51: EL SISTEMA mantendrá el texto derivado legible sobre el tema tanto en el catálogo de la tienda como en el detalle anidado.
- RF-52: MIENTRAS la lectura de la tienda está en curso en el detalle anidado, EL SISTEMA mantendrá la página de detalle con su estado de carga.
- RF-53: SI la lectura de la tienda falla en el detalle anidado, ENTONCES EL SISTEMA mantendrá operativa la página de detalle y no mostrará el bloque de tienda, de forma consistente con el detalle global.
- RF-54: SI la lectura de los datos de tienda impide renderizar el catálogo de la tienda, ENTONCES EL SISTEMA mantendrá la página con el estado de error y la acción de reintento ya definidos para la página de la tienda.
- RF-55: CUANDO el visitante activa la acción de reintento de la tienda en el catálogo o en el detalle anidado, EL SISTEMA volverá a leer la tienda y su tema.
- RF-56: CUANDO el visitante envía una búsqueda desde el detalle anidado, EL SISTEMA conservará el tamaño de página activo del storefront en la ruta del catálogo del alcance elegido.
- RF-57: CUANDO el visitante envía una búsqueda desde el detalle anidado, EL SISTEMA reflejará en la ruta del catálogo del alcance elegido el término aplicado, la página 1 y el tamaño de página activo, de forma consistente con el storefront.
- RF-58: EL SISTEMA validará que la publicación del detalle anidado pertenezca a la tienda indicada por el `sellerAccountId` de la URL.
- RF-59: SI la publicación del detalle anidado no pertenece a la tienda indicada por el `sellerAccountId` de la URL, ENTONCES EL SISTEMA la tratará como publicación no encontrada.
- RF-60: SI la publicación del detalle anidado no pertenece a la tienda indicada por el `sellerAccountId` de la URL, ENTONCES EL SISTEMA no aplicará el tema de esa tienda.
- RF-61: SI falla la lectura del tema o del logo dentro de una ruta de tienda, ENTONCES EL SISTEMA usará los colores actuales y el SVG por defecto.
- RF-62: SI falla la lectura del tema o del logo dentro de una ruta de tienda, ENTONCES EL SISTEMA mantendrá la página operativa.
- RF-63: SI el visitante abre la URL del detalle anidado sin historial del catálogo de la tienda, ENTONCES «Volver al catálogo» lo llevará a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término de búsqueda.

## Requisitos no funcionales
- Textos de interfaz en español.
- Las rutas de tienda con tema y logo son usables y legibles en anchos desde 320 px y en escritorio.
- Las rutas de tienda usan HTML semántico, son navegables con teclado y el foco es visible en el buscador, el checkbox, la lupa, la acción de volver y la acción de reintento.
- Los controles accionables de las rutas de tienda tienen un área de al menos 44 px.
- El logo del header no se deforma, no desborda el ancho disponible y no duplica para lectores de pantalla el nombre de la tienda que aparece a su lado.
- El tema de la tienda garantiza que el texto derivado cumpla el contraste WCAG AA de 4.5:1 para texto normal sobre su fondo.
- Se conserva el aspecto de escaparate de comercio electrónico / catálogo digital, amigable, moderno y eficiente; el tema personaliza colores y logo sin rediseñar la estructura ni el lenguaje visual.
- Al navegar entre el catálogo, el detalle, el catálogo global y el detalle global, la vista cambia sin recargar el documento completo.
- La aplicación del tema y del logo no cambia el título de la pestaña ni el favicon del navegador.
- No se expone lógica de servidor ni secretos en el storefront; solo se consumen los contratos públicos de catálogo y de cuentas.

## Casos límite
- Tienda sin logo: se mantiene el SVG actual del header junto al nombre de la tienda (RF-16).
- Logo que no se puede cargar: se mantiene el SVG actual del header y la página sigue operativa (RF-17).
- Tienda sin descripción: no se muestra la sección de descripción al pie del catálogo (RF-22).
- Descripción de tienda larga: se muestra completa y se ajusta al ancho sin desbordar desde 320 px (RF-18 y Requisitos no funcionales).
- Nombre de tienda largo junto al logo: la marca del header no rompe el layout ni desborda el ancho desde 320 px (Requisitos no funcionales).
- Tema con `primary` que no alcanza 4.5:1 sobre `headerBackground`: la marca usa el texto derivado por contraste (RF-49).
- Tema con `primary`, `accent` o `headerBackground` que requieren texto derivado: el texto de la interfaz cumple 4.5:1 (RF-47 y RF-50).
- Navegación de una ruta de tienda a una ruta global: se restauran los colores actuales del storefront (RF-4 y RF-12).
- Apertura directa de la URL de un detalle anidado de una publicación visible: se aplica el tema de la tienda de la URL (RF-11 y RF-29).
- Publicación no visible en el detalle anidado: se muestra el estado de publicación no encontrada dentro del contexto de la tienda (RF-32).
- Publicación de otro vendedor en la ruta del detalle anidado: se valida la pertenencia, se trata como publicación no encontrada y no se aplica el tema de esa tienda (RF-58, RF-59 y RF-60).
- Búsqueda desde el detalle anidado con la opción marcada y sin coincidencias: el catálogo de la tienda muestra su estado vacío de búsqueda (RF-35).
- Búsqueda desde el detalle anidado con la opción desmarcada: se navega al catálogo global con el término aplicado (RF-37).
- Término compuesto solo por espacios en el detalle anidado: se trata como búsqueda vacía (RF-40).
- Lectura de los datos de tienda fallida en el catálogo: se mantiene el estado de error con acción de reintento (RF-54 y RF-55).
- Lectura de la tienda fallida en el detalle anidado: la página sigue operativa sin el bloque de tienda (RF-53).
- Fallo de lectura del tema o del logo dentro de una ruta de tienda: se usan los colores actuales y el SVG por defecto y la página sigue operativa (RF-61 y RF-62).
- Entrada directa al detalle anidado sin historial del catálogo de la tienda: «Volver al catálogo» lleva a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término de búsqueda (RF-63).
- Publicación de la tienda correcta en la URL anidada pero sin historial del catálogo: el detalle se muestra con el tema de la tienda y la acción de volver usa los valores por defecto (RF-29 y RF-63).

## Fuera de alcance
- Almacenar la tienda, sus colores o sus imágenes en el storefront.
- Calcular, filtrar o validar resultados de catálogo.
- Configurar, editar, subir o eliminar el tema, el logo o la descripción de la tienda desde el storefront.
- Modificar `fes-account-api`, `fes-panel-web`, `fes-panel-api` o `fes-infra`.
- Implementar la lectura de tiendas, el almacenamiento de imágenes o la validación de vendedores (responsabilidad de `fes-account-api`).
- Cambiar el `document.title`, el favicon o el título de la pestaña del navegador.
- Usar el logo de la tienda como imagen de pestaña o de marcador.
- Rediseño general del storefront, del header, de las tarjetas o del lenguaje visual.
- Agregar colores, tokens de tema o campos de tienda distintos de los definidos en el contrato público.
- Precargar, sincronizar o actualizar en vivo el tema, el logo o la descripción cuando el vendedor los cambia.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Autenticación, Keycloak u otros flujos de negocio no descritos en esta spec.

## Criterios de finalización
- Todos los RF verificables están cubiertos y pasan sus comprobaciones.
- Demostración manual: el catálogo de una tienda aplica sus cinco colores al header y a los bordes de componentes, muestra su logo junto al nombre y su descripción centrada al pie con divisor y espaciado reducido; el catálogo global conserva los colores actuales.
- Demostración manual: al abrir el detalle de un producto desde el catálogo de una tienda se abre `/shop/:sellerAccountId/publication/:id` con el tema y el logo de esa tienda, la opción «buscar dentro de esta tienda» marcada por defecto y la acción «Volver al catálogo» hacia esa tienda; el detalle global conserva el aspecto actual.
- Comprobación de contexto: «Volver al catálogo» desde el detalle anidado vuelve al catálogo de la tienda conservando `sellerAccountId`, término de búsqueda, página y tamaño de página cuando se llegó desde ese catálogo; el buscador con la opción marcada busca dentro de la tienda y con la opción desmarcada navega al catálogo global.
- Comprobación de pertenencia: una URL anidada que identifica una publicación de otro vendedor se trata como publicación no encontrada y no aplica el tema de esa tienda.
- Comprobación de retorno directo: al abrir el detalle anidado por URL directa sin historial, «Volver al catálogo» lleva al catálogo de esa tienda con página 1, tamaño por defecto y sin término de búsqueda.
- Comprobación de legibilidad: la marca usa `primary` cuando alcanza 4.5:1 sobre `headerBackground` y, cuando no, usa el texto derivado; el texto de la interfaz sobre los colores del tema cumple contraste WCAG AA de 4.5:1.
- Comprobación de logo: una tienda sin logo o con un logo que no carga mantiene el SVG actual del header; el título de la pestaña y el favicon no cambian.
- Comprobación de respaldo: un fallo de lectura del tema o del logo usa los colores actuales y el SVG por defecto y mantiene la página operativa; un fallo de los datos de tienda que impide renderizar el catálogo mantiene el estado de error con reintento.
- Comprobación de estados: se ven los estados de carga, vacío, error y reintento ya definidos para el catálogo de la tienda y el detalle, y el detalle anidado sigue operativo cuando falla la lectura de la tienda.
- Comprobación en tamaño móvil (desde 320 px) y escritorio de las rutas de tienda y globales, con navegación por teclado y foco visible.

## Decisiones resueltas
- El detalle dentro de una tienda usa la ruta anidada `/shop/:sellerAccountId/publication/:id`; el detalle global permanece en `/publication/:id` (RF-25 y RF-26).
- El tema y el logo se aplican solo en el catálogo de la tienda y en el detalle anidado; el catálogo global y el detalle global conservan los colores actuales (RF-1 a RF-4 y RF-12).
- La descripción de la tienda se muestra solo al pie del catálogo de la tienda, centrada, con divisor y espaciado interior reducido; no se muestra en el detalle ni fuera de la tienda (RF-18 a RF-24).
- El logo reemplaza únicamente el SVG del header junto al nombre de la tienda, no el favicon ni el título de la pestaña (RF-13 a RF-15).
- El checkbox «buscar dentro de esta tienda» se conserva en el detalle anidado, marcado por defecto, y mantiene el `sellerAccountId` de la tienda al buscar dentro de ella (RF-33 a RF-36).
- «Volver al catálogo» del detalle anidado vuelve al catálogo de esa tienda conservando `sellerAccountId`, término de búsqueda, página y tamaño de página cuando el visitante llegó desde ese catálogo (RF-42 a RF-45).
- La marca del header usa `primary` si alcanza 4.5:1 sobre `headerBackground`; en caso contrario usa el color de texto derivado por contraste (RF-48 y RF-49).
- El tema se obtiene del contrato público de tienda y se aplica sin recargar el documento completo (RF-10 y Requisitos no funcionales).
- Si una URL de detalle anidado identifica una publicación que no pertenece al `sellerAccountId` de la URL (URL manipulada, vieja o inconsistente), se valida la pertenencia y se trata como publicación no encontrada, sin aplicar el tema de esa tienda (RF-58, RF-59 y RF-60).
- Si falla la lectura del tema o del logo dentro de una ruta de tienda, se usan los colores actuales y el SVG por defecto y la página sigue operativa; un fallo de los datos de tienda que impide renderizar el catálogo mantiene el estado de error con reintento (RF-54, RF-61 y RF-62).
- Si el visitante entra por URL directa al detalle anidado sin historial del catálogo de la tienda, «Volver al catálogo» lleva a `/shop/:sellerAccountId` con página 1, tamaño por defecto y sin término de búsqueda (RF-63).
- Esta spec reemplaza la decisión de la spec 004 de no mostrar la descripción de la tienda (RF-18 a RF-24).

## Dudas abiertas
Ninguna.
