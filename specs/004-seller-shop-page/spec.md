# Spec 004 — Página pública de la tienda del vendedor

## Contexto y objetivo
Hoy el visitante puede ver el detalle de una publicación y el nombre público de la tienda del vendedor, pero no puede entrar a esa tienda para descubrir todo lo que vende. Este corte agrega una página pública de tienda, alcanzable desde el bloque de tienda del detalle, que reutiliza el layout del storefront: la marca visible del header muestra el nombre de la tienda en lugar de «Friendly E-Shop», con el buscador y una grilla con las publicaciones de esa tienda. Solo en esta página el buscador ofrece una opción marcada por defecto para limitar la búsqueda a la tienda; si el visitante la desmarca y busca, la búsqueda recorre todo el catálogo. El objetivo es que cualquier visitante pueda explorar el surtido de un vendedor concreto y buscar dentro de su tienda o en todo el catálogo, conservando la paginación y el tamaño de página del storefront, sin cambiar el lenguaje visual ni el título de la pestaña del navegador.

## Usuarios / actores
- Visitante anónimo de la tienda.
- Visitante con sesión de cuenta iniciada.

## Historias de usuario
- H1: Como visitante quiero entrar a la tienda del vendedor desde el detalle de una publicación para ver todo lo que ese vendedor vende.
- H2: Como visitante quiero ver el nombre de la tienda como marca del header en su página para saber en qué tienda estoy.
- H3: Como visitante quiero buscar productos dentro de una tienda concreta por defecto para encontrar algo de ese vendedor sin recorrer toda la grilla.
- H4: Como visitante quiero poder desmarcar la búsqueda dentro de la tienda y buscar en todo el catálogo para ampliar el alcance de mi búsqueda.
- H5: Como visitante quiero que la página conserve la paginación y el tamaño de página del storefront para recorrer el surtido de la tienda igual que el catálogo.
- H6: Como visitante quiero que si la tienda no existe o el vendedor no tiene tienda configurada me lleven al catálogo global para no quedar en una página vacía.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO el visitante activa el bloque de tienda del vendedor en la página de detalle de una publicación, EL SISTEMA abrirá la página pública de la tienda de ese vendedor.
- RF-2: EL SISTEMA expondrá la página de la tienda en la ruta pública `/shop/:sellerAccountId`, identificando la tienda por el identificador público del vendedor.
- RF-3: CUANDO el visitante abre, recarga o comparte la URL de una tienda existente, EL SISTEMA mostrará la página de esa tienda.
- RF-4: CUANDO el visitante abre la página de la tienda, EL SISTEMA obtendrá el nombre y la descripción de la tienda del vendedor por su identificador público.
- RF-5: EL SISTEMA mostrará el nombre de la tienda como texto de marca visible del header en la página de la tienda, en lugar de «Friendly E-Shop».
- RF-6: EL SISTEMA mantendrá sin cambios el título de la pestaña del navegador en la página de la tienda.
- RF-7: EL SISTEMA conservará la descripción de la tienda para uso futuro y no la mostrará en la página de la tienda.
- RF-8: EL SISTEMA mostrará en la página de la tienda, dentro del layout del storefront, el buscador del header y una grilla con las publicaciones de esa tienda.
- RF-9: EL SISTEMA mostrará en la grilla de la tienda las mismas tarjetas del storefront, con imagen, nombre, precio y moneda, y el marcador visual cuando falte la imagen.
- RF-10: EL SISTEMA conservará en la página de la tienda la paginación y el tamaño de página del storefront.
- RF-11: DONDE el visitante esté en la página de la tienda, EL SISTEMA mostrará junto al buscador una opción «buscar dentro de esta tienda».
- RF-12: EL SISTEMA mostrará esa opción marcada por defecto al abrir la página de la tienda.
- RF-13: EL SISTEMA no mostrará la opción de búsqueda dentro de la tienda fuera de la página de la tienda.
- RF-14: CUANDO el visitante envía un término de búsqueda con la opción marcada, EL SISTEMA mostrará las publicaciones de esa tienda cuyo nombre coincide con el término.
- RF-15: CUANDO el visitante envía un término de búsqueda con la opción desmarcada, EL SISTEMA navegará al catálogo global y mostrará las publicaciones de todo el catálogo cuyo nombre coincide con el término.
- RF-16: EL SISTEMA aplicará el término del buscador al presionar Enter o al activar la lupa, de forma consistente con el storefront.
- RF-17: CUANDO el visitante envía el buscador con el campo vacío o con solo espacios, EL SISTEMA mostrará la grilla del alcance activo sin filtrar por nombre.
- RF-18: EL SISTEMA reflejará en la URL de la página de la tienda el término de búsqueda, la página y el tamaño de página cuando el alcance sea la tienda, de forma consistente con el storefront.
- RF-19: CUANDO el visitante elige otra página en la página de la tienda, EL SISTEMA mostrará las publicaciones de esa página con el tamaño de página activo y conservará el término y el alcance de búsqueda.
- RF-20: CUANDO el visitante elige otro tamaño de página en la página de la tienda, EL SISTEMA recargará la grilla desde la página 1 conservando el término y el alcance de búsqueda.
- RF-21: MIENTRAS la lectura de la tienda está en curso, EL SISTEMA mostrará un estado de carga en la página de la tienda.
- RF-22: MIENTRAS la lectura de las publicaciones está en curso, EL SISTEMA mostrará un estado de carga en la grilla de la tienda.
- RF-23: SI la búsqueda o la página solicitada no devuelven publicaciones pero la tienda tiene publicaciones publicadas, ENTONCES EL SISTEMA mostrará un estado vacío que indique que no hay productos para esa búsqueda.
- RF-24: SI la tienda no tiene publicaciones publicadas y no hay una búsqueda activa, ENTONCES EL SISTEMA mostrará un estado vacío que indique que esa tienda todavía no tiene productos disponibles.
- RF-25: SI la lectura de las publicaciones falla o no responde, ENTONCES EL SISTEMA mostrará un estado de error con un mensaje en español y una acción de reintento.
- RF-26: CUANDO el visitante activa la acción de reintento, EL SISTEMA volverá a leer las publicaciones.
- RF-27: SI el vendedor identificado en la URL no existe, ENTONCES EL SISTEMA redirigirá al visitante al catálogo global.
- RF-28: SI el vendedor existe pero no tiene tienda configurada, ENTONCES EL SISTEMA redirigirá al visitante al catálogo global.
- RF-29: MIENTRAS la página de la tienda muestra la carga de las publicaciones, EL SISTEMA mantendrá visible y usable el buscador del header.
- RF-30: EL SISTEMA permitirá ver la página de la tienda sin iniciar sesión.
- RF-31: EL SISTEMA mantendrá en la página de la tienda el header y sus acciones de cuenta consistentes con el storefront, salvo el texto de marca del header.
- RF-32: EL SISTEMA limitará el término del buscador de la página de la tienda a un máximo de 100 caracteres antes de aplicarlo, de forma consistente con el storefront.
- RF-33: SI la URL de la página de la tienda trae una `page` no numérica, menor a 1 o mayor al total de páginas, ENTONCES EL SISTEMA corregirá la navegación a la página 1 y lo reflejará en la URL.
- RF-34: EL SISTEMA ofrecerá en la página de la tienda los mismos tamaños de página del storefront: 12, 24, 48, 64 y 100.
- RF-35: SI la lectura de la tienda falla por un error de red o del servicio, ENTONCES EL SISTEMA mantendrá la página de la tienda y mostrará un estado de error con un mensaje en español y una acción de reintento.
- RF-36: CUANDO el visitante activa la acción de reintento de la lectura de la tienda, EL SISTEMA volverá a leer la tienda.
- RF-37: CUANDO el visitante envía una búsqueda global con la opción desmarcada, EL SISTEMA reflejará en la URL del catálogo global el término de búsqueda, la página y el tamaño de página, de forma consistente con el storefront.

## Requisitos no funcionales
- Textos de interfaz en español.
- La página de la tienda es usable y legible en anchos desde 320 px y en escritorio.
- La página de la tienda usa HTML semántico, es navegable con teclado y el foco es visible en el buscador, la opción de búsqueda dentro de la tienda, la lupa, el selector de tamaño de página y la paginación.
- La opción de búsqueda dentro de la tienda tiene una etiqueta accesible y un área operativa de al menos 44 px.
- Se conserva el aspecto de escaparate de comercio electrónico / catálogo digital, amigable, moderno y eficiente, con el lenguaje visual existente y sin rediseño general.
- Al buscar, cambiar de página o cambiar el tamaño de página, la vista actualiza el contenido sin recargar el documento completo.
- La página sigue siendo parte de la SPA: el chrome global permanece montado y la grilla se renderiza dentro del layout del router.
- No se expone lógica de servidor ni secretos en la tienda; solo se consumen los contratos públicos del catálogo y de cuentas.

## Casos límite
- Vendedor inexistente: redirección al catálogo global (RF-27).
- Identificador de vendedor con formato inválido en la URL: se trata como inexistente y redirige al catálogo global (RF-27).
- Vendedor existente sin tienda configurada: redirección al catálogo global (RF-28).
- Tienda sin publicaciones publicadas y sin búsqueda: estado vacío propio de la tienda (RF-24).
- Búsqueda dentro de la tienda sin coincidencias: estado vacío que indica que no hay productos para esa búsqueda (RF-23).
- Búsqueda global sin coincidencias: estado vacío que indica que no hay productos para esa búsqueda (RF-23).
- Término compuesto solo por espacios: se trata como búsqueda vacía (RF-17).
- Término de búsqueda muy largo o con caracteres especiales: se limita a 100 caracteres antes de aplicarlo y no se restringen caracteres (RF-32).
- URL con `page` no numérica, menor a 1 o mayor al total de páginas: se corrige a la página 1 y se refleja en la URL (RF-33).
- Tienda sin descripción: la descripción se conserva vacía y no se muestra, sin afectar el resto de la página (RF-7).
- Nombre de tienda largo: la marca visible del header no rompe el layout ni desborda el ancho desde 320 px (RF-5).
- Lectura de publicaciones fallida o sin respuesta: estado de error con acción de reintento (RF-25 y RF-26).
- Lectura de la tienda fallida por red o servicio: la página se mantiene y muestra un estado de error con acción de reintento, sin redirigir al catálogo global (RF-35 y RF-36).
- Búsqueda global con la opción desmarcada: navega al catálogo global y refleja término, página y tamaño en su URL (RF-15 y RF-37).
- Recarga o compartición de la URL de la tienda: reproduce la tienda, la búsqueda, la página y el tamaño de página (RF-3 y RF-18).

## Fuera de alcance
- Implementar el filtrado del catálogo, la consulta a bases de datos o cualquier cálculo de resultados (responsabilidad de `fes-catalog-api`).
- Implementar la lectura de tiendas o la validación de vendedores (responsabilidad de `fes-account-api`).
- Modificar `fes-catalog-api`, `fes-account-api` o `fes-panel-api`.
- Cambiar el `document.title` o el título de la pestaña del navegador.
- Mostrar la descripción de la tienda en esta iteración.
- Rediseño general del storefront, del header o del lenguaje visual.
- Edición, publicación o baja de publicaciones o de la tienda.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Marcar favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Filtros u orden por campos distintos del nombre.
- Autenticación, Keycloak u otros flujos de negocio no descritos en esta spec.
- Actualización automática en vivo cuando cambian las publicaciones de la tienda.

## Criterios de finalización
- Todos los RF verificables están cubiertos y pasan sus comprobaciones.
- Demostración manual: al activar el bloque de tienda del detalle se abre `/shop/:sellerAccountId` con el nombre de la tienda como marca del header, el buscador con la opción «buscar dentro de esta tienda» marcada por defecto y la grilla de esa tienda; el título de la pestaña no cambia.
- Comprobación de búsqueda: con la opción marcada, la búsqueda se limita a las publicaciones de la tienda; al desmarcarla y buscar, la búsqueda alcanza todo el catálogo; el comportamiento de Enter, lupa, término vacío, límite de 100 caracteres y corrección de `page` es consistente con el storefront.
- Comprobación de paginación: se conservan los tamaños de página 12, 24, 48, 64 y 100, y al cambiar de página o de tamaño se conserva el término y el alcance de búsqueda y se refleja en la URL.
- Comprobación de redirección: un vendedor inexistente, un identificador inválido o un vendedor sin tienda configurada redirigen al catálogo global.
- Comprobación de estados: se ven los estados de carga de la tienda y de la grilla, los estados vacíos de tienda sin productos y de búsqueda sin coincidencias, y los estados de error con acción de reintento para publicaciones y para la lectura de la tienda.
- Comprobación en tamaño móvil (desde 320 px) y escritorio de la página de la tienda, con navegación por teclado y foco visible.
- Comprobación de alcance: la descripción de la tienda no se muestra y no se modifica el título de la pestaña ni el resto del lenguaje visual.

## Decisiones resueltas
- La página de la tienda se alcanza activando el bloque de tienda de la página de detalle de una publicación (RF-1).
- La marca visible del header pasa a mostrar el nombre de la tienda; el título de la pestaña del navegador no cambia (RF-5 y RF-6).
- La descripción de la tienda se conserva para uso futuro pero no se muestra en esta iteración (RF-7).
- La opción «buscar dentro de esta tienda» aparece solo en la página de la tienda, marcada por defecto; al desmarcarla, la búsqueda recorre todo el catálogo (RF-11 a RF-15).
- Al desmarcar la opción y buscar, el visitante navega al catálogo global y la búsqueda queda reflejada en la URL del catálogo global (RF-15 y RF-37).
- Un vendedor inexistente o sin tienda configurada redirige al catálogo global (RF-27 y RF-28).
- Un fallo de red o del servicio al leer la tienda no redirige: la página de la tienda se mantiene con un estado de error y acción de reintento (RF-35 y RF-36).
- Se conservan la paginación y los tamaños de página del storefront (RF-10 y RF-34).
- Se conserva el lenguaje visual del storefront sin rediseño general (Requisitos no funcionales).

## Dudas abiertas
Ninguna.
