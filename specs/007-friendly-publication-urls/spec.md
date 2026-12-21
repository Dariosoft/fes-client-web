# Spec 007 — URLs amigables en el storefront

## Contexto y objetivo
Hoy el catálogo de una tienda y el detalle de una publicación se identifican en la URL mediante identificadores UUID, de modo que los enlaces dependen de valores internos y se rompen cuando el vendedor cambia el slug de su tienda o el nombre de un producto. Este corte reemplaza esas URLs por rutas amigables basadas en el slug y el identificador público de la tienda y de la publicación, resuelve tienda y producto por esos identificadores públicos, arma los enlaces con el slug vigente y redirige con `replace` a la URL canónica cuando un enlace recibido conserva un slug anterior. Los identificadores con formato UUID dejan de resolver y se muestran como no encontrados. El objetivo es que los enlaces del storefront sean legibles, compartibles, recargables y estables ante cambios de slug o de nombre, preservando el contexto de tienda o global, la búsqueda, la paginación, el tema y los estados existentes.

## Usuarios / actores
- Visitante anónimo de la tienda.
- Visitante con sesión de cuenta iniciada.
- Vendedor que cambia el slug de su tienda o el nombre de un producto fuera de este repositorio.

## Historias de usuario
- H1: Como visitante quiero abrir el catálogo de una tienda con una URL legible que incluya su slug e identificador público para reconocer y compartir mejor el enlace.
- H2: Como visitante quiero abrir el detalle de una publicación con una URL legible en el catálogo global o dentro de una tienda para compartirlo con su contexto correcto.
- H3: Como visitante quiero que un enlace armado con un slug anterior de tienda o de producto me lleve a la URL vigente para que los enlaces guardados sigan funcionando después de un cambio de slug o de nombre.
- H4: Como visitante quiero que la URL vigente se muestre en la barra de direcciones cuando llego por un enlace anterior para poder copiar y compartir el enlace canónico.
- H5: Como visitante quiero que un identificador UUID de una URL vieja se muestre como no encontrado para no acceder a contenido por identificadores internos que ya no se usan.
- H6: Como visitante quiero abrir una publicación usando solo su identificador público cuando no tengo el slug para llegar al mismo detalle.
- H7: Como visitante quiero que los enlaces de las tarjetas, del bloque de tienda, del buscador y de «Volver al catálogo» usen la URL canónica vigente para navegar siempre por enlaces coherentes.
- H8: Como visitante quiero que el detalle dentro de una tienda me muestre como no encontrada una publicación de otro vendedor para no ver contenido fuera de su contexto.
- H9: Como visitante quiero conservar el tema, la descripción, el buscador dentro de la tienda, la paginación y los estados de carga, vacío y error al usar las nuevas URLs.
- H10: Como visitante quiero que las nuevas URLs se puedan abrir, recargar y compartir sin iniciar sesión.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: EL SISTEMA expondrá el catálogo de una tienda en la ruta `/shop/{shopSlug}`, con `shopSlug` en formato `{slug}-{publicId}`.
- RF-2: EL SISTEMA expondrá el detalle de una publicación dentro de una tienda en la ruta `/shop/{shopSlug}/publication/{productRef}`.
- RF-3: EL SISTEMA expondrá el detalle global de una publicación en la ruta `/publication/{productRef}`.
- RF-4: EL SISTEMA aceptará como `productRef` el formato `{slug}-{publicId}`.
- RF-5: EL SISTEMA aceptará como `productRef` el formato `{publicId}` sin slug.
- RF-6: EL SISTEMA armará los enlaces de las tarjetas del catálogo global con la ruta `/publication/{slug}-{publicId}` usando el slug y el `publicId` vigentes de la publicación.
- RF-7: EL SISTEMA armará los enlaces de las tarjetas del catálogo de una tienda con la ruta `/shop/{shopSlug}/publication/{slug}-{publicId}` usando el slug y el `publicId` vigentes de la tienda y de la publicación.
- RF-8: EL SISTEMA armará el enlace del bloque de tienda del detalle global con la ruta `/shop/{shopSlug}` usando el slug y el `publicId` vigentes de la tienda.
- RF-9: EL SISTEMA armará la acción «Volver al catálogo» del detalle dentro de una tienda con la ruta canónica `/shop/{shopSlug}` de esa tienda.
- RF-10: EL SISTEMA armará la navegación de búsqueda dentro de una tienda con la ruta canónica `/shop/{shopSlug}` de esa tienda.
- RF-11: EL SISTEMA conservará en las rutas de tienda el término de búsqueda, la página y el tamaño de página ya definidos para el catálogo de la tienda.
- RF-12: CUANDO el visitante abre, recarga o comparte la URL `/shop/{shopSlug}`, EL SISTEMA resolverá la tienda con la lectura pública `GET /accounts/shops/{shopSlug}`.
- RF-13: CUANDO la tienda se resuelve con éxito, EL SISTEMA obtendrá sus publicaciones usando el `sellerAccountId` que entrega la tienda resuelta.
- RF-14: CUANDO el visitante abre, recarga o comparte la URL de un detalle de publicación, EL SISTEMA resolverá la publicación con la lectura pública `GET /catalog/publication/{productRef}`.
- RF-15: CUANDO el visitante abre el detalle global de una publicación, EL SISTEMA obtendrá los datos de la tienda con la lectura pública `GET /accounts/shops/by-account/{sellerAccountId}` usando el `sellerAccountId` de la publicación.
- RF-16: EL SISTEMA consumirá de la tienda pública el `sellerAccountId`, el `slug` y el `publicId` para resolver la tienda, armar sus enlaces canónicos y validar la pertenencia de publicaciones.
- RF-17: EL SISTEMA consumirá del producto del listado y del detalle el `slug` y el `publicId` para armar enlaces canónicos y validar el slug recibido.
- RF-18: EL SISTEMA validará en el detalle dentro de una tienda que la publicación resuelta pertenezca al `sellerAccountId` de la tienda resuelta.
- RF-19: SI la publicación del detalle dentro de una tienda no pertenece al `sellerAccountId` de la tienda resuelta, ENTONCES EL SISTEMA mostrará el estado de publicación no encontrada.
- RF-20: SI la publicación del detalle dentro de una tienda no pertenece al `sellerAccountId` de la tienda resuelta, ENTONCES EL SISTEMA no aplicará el tema de esa tienda.
- RF-21: SI el `shopSlug` recibido en el catálogo de una tienda no coincide con el `{slug}-{publicId}` vigente de la tienda resuelta, ENTONCES EL SISTEMA redirigirá con `replace` a `/shop/{shopSlugVigente}` conservando el término de búsqueda, la página y el tamaño de página.
- RF-22: SI el `shopSlug` recibido en el detalle dentro de una tienda no coincide con el `{slug}-{publicId}` vigente de la tienda resuelta, ENTONCES EL SISTEMA redirigirá con `replace` a `/shop/{shopSlugVigente}/publication/{productRef}` conservando el contexto de tienda, la publicación solicitada y los parámetros de URL presentes.
- RF-23: SI el slug recibido en el `productRef` del detalle global no coincide con el slug vigente de la publicación resuelta, ENTONCES EL SISTEMA redirigirá con `replace` a `/publication/{slug}-{publicId}` vigente conservando el contexto global y los parámetros de URL presentes.
- RF-24: SI el slug recibido en el `productRef` del detalle dentro de una tienda no coincide con el slug vigente de la publicación resuelta, ENTONCES EL SISTEMA redirigirá con `replace` a `/shop/{shopSlugVigente}/publication/{slug}-{publicId}` vigente conservando el contexto de tienda y los parámetros de URL presentes.
- RF-25: CUANDO una tienda cambia su slug, EL SISTEMA seguirá resolviendo los enlaces armados con el slug anterior y los redirigirá a la URL canónica vigente.
- RF-26: CUANDO una publicación cambia su slug, EL SISTEMA seguirá resolviendo los enlaces armados con el slug anterior y los redirigirá a la URL canónica vigente.
- RF-27: CUANDO el `productRef` recibido está en formato `{publicId}` sin slug, EL SISTEMA mostrará el detalle de esa publicación en el contexto global o de tienda correspondiente.
- RF-28: CUANDO el `shopSlug` o el slug del `productRef` recibido ya coincide con el vigente, EL SISTEMA no realizará una redirección canónica.
- RF-29: CUANDO el SISTEMA redirige a una URL canónica, EL SISTEMA conservará el estado de navegación del contexto de catálogo para que «Volver al catálogo» mantenga el término de búsqueda, la página y el tamaño de página.
- RF-30: SI el `shopSlug` recibido tiene formato UUID, ENTONCES EL SISTEMA no resolverá la tienda y la tratará como inexistente, redirigiendo al catálogo global según el comportamiento vigente de tienda no encontrada.
- RF-31: SI el `productRef` recibido en el detalle global o dentro de una tienda tiene formato UUID, ENTONCES EL SISTEMA no resolverá la publicación y mostrará el estado de publicación no encontrada.
- RF-32: SI la lectura de la tienda no encuentra la tienda solicitada, ENTONCES EL SISTEMA redirigirá al catálogo global según el comportamiento vigente de tienda no encontrada.
- RF-33: SI la lectura de la publicación no encuentra una publicación visible, ENTONCES EL SISTEMA mostrará el estado de publicación no encontrada en el contexto global o de tienda correspondiente.
- RF-34: MIENTRAS se resuelve la tienda o la publicación con los nuevos identificadores, EL SISTEMA mostrará los estados de carga existentes sin presentar contenido parcial.
- RF-35: SI la lectura de la tienda o de la publicación falla por red o servicio, ENTONCES EL SISTEMA mantendrá los estados de error y reintento existentes para la vista correspondiente.
- RF-36: EL SISTEMA conservará en las rutas canónicas de tienda el tema, el logo, la descripción, la búsqueda dentro de la tienda, la paginación, el tamaño de página y los estados vacíos existentes.
- RF-37: EL SISTEMA conservará el catálogo global sin tema de tienda, sin filtro de vendedor y sin agrupación por categoría.
- RF-38: EL SISTEMA mantendrá sin cambios el título de la pestaña y el favicon del navegador.
- RF-39: EL SISTEMA permitirá abrir y recargar las rutas canónicas de tienda y de detalle sin iniciar sesión.

## Requisitos no funcionales
- Textos de interfaz en español.
- Las rutas canónicas de tienda y de detalle son usables y legibles en anchos desde 320 px y en escritorio.
- Se conservan el HTML semántico, la navegación por teclado, el foco visible y las áreas accionables de al menos 44 px de los enlaces y controles existentes.
- Se conserva el aspecto de escaparate de comercio electrónico / catálogo digital con el lenguaje visual existente y sin rediseño general.
- Al navegar, redirigir con `replace` o actualizar la URL, la vista cambia sin recargar el documento completo y sin agregar una entrada nueva al historial.
- Las redirecciones canónicas no dejan la página en un estado de carga permanente ni muestran contenido de un slug incorrecto.
- Los segmentos de URL se codifican al armar los enlaces para no romper rutas con caracteres especiales.
- No se expone lógica de servidor ni secretos en el storefront; solo se consumen los contratos públicos de catálogo y de cuentas.
- No se envía telemetría directamente a Loki, Prometheus o Tempo desde el navegador.

## Casos límite
- URL de tienda con slug anterior: la tienda se resuelve y se redirige a `/shop/{shopSlug}` vigente (RF-21 y RF-25).
- URL de tienda con slug anterior en un detalle dentro de tienda: se redirige a `/shop/{shopSlug}/publication/{productRef}` vigente conservando la publicación solicitada (RF-22 y RF-25).
- URL de tienda con slug anterior y término de búsqueda, página o tamaño de página: la redirección conserva esos parámetros (RF-21).
- URL de detalle global con slug anterior de producto: se redirige a `/publication/{slug}-{publicId}` vigente (RF-23 y RF-26).
- URL de detalle dentro de tienda con slug anterior de producto: se redirige a `/shop/{shopSlug}/publication/{slug}-{publicId}` vigente (RF-24 y RF-26).
- URL de detalle con `productRef` en formato `{publicId}` sin slug: se muestra el detalle en el contexto global o de tienda correspondiente (RF-5 y RF-27).
- URL de tienda o de detalle con slug vigente: no se realiza redirección (RF-28).
- URL de tienda con formato UUID: la tienda se trata como inexistente y redirige al catálogo global (RF-30).
- URL de detalle global con `productRef` en formato UUID: se muestra publicación no encontrada (RF-31).
- URL de detalle dentro de tienda con `productRef` en formato UUID: se muestra publicación no encontrada dentro del contexto de tienda (RF-31).
- URL de detalle dentro de tienda con producto de otro vendedor: se muestra publicación no encontrada y no se aplica el tema de la tienda (RF-19 y RF-20).
- URL canónica de tienda inexistente: redirección al catálogo global (RF-32).
- URL canónica de publicación inexistente o no visible: publicación no encontrada en el contexto correspondiente (RF-33).
- Redirección canónica desde un enlace que llegó desde el catálogo: «Volver al catálogo» conserva búsqueda, página y tamaño de página (RF-29).
- Recarga o compartición de una URL canónica de tienda o de detalle: reproduce el mismo contenido en el contexto global o de tienda (RF-12, RF-14 y RF-39).
- Tienda sin publicaciones, búsqueda sin coincidencias y errores de lectura: se conservan los estados existentes en las nuevas rutas (RF-34, RF-35 y RF-36).
- Enlaces armados por tarjetas, bloque de tienda, buscador y «Volver al catálogo» usan siempre slug y `publicId` vigentes (RF-6 a RF-10).
- Slug o `publicId` con caracteres que requieren codificación en URL: el enlace se arma codificado y la ruta sigue resolviendo (Requisitos no funcionales).

## Fuera de alcance
- Generar o calcular slugs o `public_id` de tiendas y publicaciones (responsabilidad de `fes-account-api` y `fes-catalog-api`).
- Editar tiendas, nombres o slugs de publicaciones desde el storefront (responsabilidad de `fes-panel-web`).
- Modificar los contratos de API de `fes-account-api` o `fes-catalog-api`; el storefront consume el contrato público acordado que ya expone `sellerAccountId`, `slug` y `publicId`.
- Modificar `fes-account-api`, `fes-catalog-api`, `fes-panel-web` o `fes-infra`.
- Resolver o redirigir identificadores con formato UUID de URLs anteriores; dejan de resolver y se muestran como no encontrados.
- Implementar redirecciones HTTP en el servidor o en nginx; las redirecciones canónicas son navegación del storefront con `replace`.
- Cambiar el título de la pestaña, el favicon o el `document.title`.
- Rediseño general del storefront, del header, de las tarjetas, del detalle o del lenguaje visual.
- Cambiar el comportamiento de búsqueda, paginación, agrupación por categoría, tema, logo o descripción de tienda.
- Compra, carrito, cantidad, checkout o cualquier acción transaccional.
- Favoritos, reseñas, calificaciones, comentarios y recomendaciones.
- Autenticación, Keycloak u otros flujos de negocio no descritos en esta spec.

## Criterios de finalización
- Todos los RF verificables están cubiertos y sus comprobaciones pasan.
- Demostración manual: el catálogo de una tienda se abre en `/shop/{slug}-{publicId}`; el detalle dentro de tienda se abre en `/shop/{slug}-{publicId}/publication/{slugProducto}-{publicIdProducto}`; el detalle global se abre en `/publication/{slugProducto}-{publicIdProducto}`.
- Comprobación de enlaces: las tarjetas, el bloque de tienda del detalle global, el buscador dentro de la tienda y «Volver al catálogo» arman las rutas canónicas con el slug y el `publicId` vigentes.
- Comprobación de enlaces anteriores: una URL con slug anterior de tienda o de producto resuelve el recurso y redirige con `replace` a la URL canónica conservando el contexto de tienda o global y el estado de navegación.
- Comprobación de `productRef` sin slug: un enlace `/publication/{publicId}` y uno `/shop/{shopSlug}/publication/{publicId}` muestran el detalle correspondiente.
- Comprobación de UUID: una URL de tienda con UUID redirige al catálogo global; una URL de detalle con UUID muestra publicación no encontrada sin llamar a la lectura de publicación.
- Comprobación de pertenencia: una URL de detalle dentro de una tienda con una publicación de otro vendedor muestra publicación no encontrada y no aplica el tema de esa tienda.
- Comprobación de resolución: la tienda se resuelve con `GET /accounts/shops/{shopSlug}`; el catálogo de tienda usa el `sellerAccountId` de la tienda resuelta; el detalle global obtiene la tienda con `GET /accounts/shops/by-account/{sellerAccountId}`; el detalle se resuelve con `GET /catalog/publication/{productRef}`.
- Comprobación de continuidad: las nuevas rutas conservan tema, logo, descripción, búsqueda dentro de la tienda, paginación, tamaño de página, estados de carga, vacío, error y reintento; el catálogo global conserva su aspecto y comportamiento.
- Comprobación en tamaño móvil (desde 320 px) y escritorio, con navegación por teclado y foco visible, sin cambios en el título de la pestaña ni en el favicon.

## Decisiones resueltas
- Las rutas canónicas son `/shop/{shopSlug}`, `/shop/{shopSlug}/publication/{productRef}` y `/publication/{productRef}`; `shopSlug = {slug}-{publicId}` y `productRef = {slug}-{publicId}` o `{publicId}` (RF-1 a RF-5).
- La tienda se resuelve con `GET /accounts/shops/{shopSlug}` y el detalle global obtiene la tienda con `GET /accounts/shops/by-account/{sellerAccountId}`; el detalle de publicación se resuelve con `GET /catalog/publication/{productRef}` (RF-12, RF-14 y RF-15).
- El catálogo de una tienda obtiene sus publicaciones con el `sellerAccountId` de la tienda resuelta (RF-13).
- La tienda pública expone `sellerAccountId`, `slug` y `publicId` además de sus datos visuales; el producto del listado y del detalle expone `slug` y `publicId` (RF-16 y RF-17).
- Los enlaces internos se arman con el slug y el `publicId` vigentes (RF-6 a RF-10).
- Si el slug recibido de tienda o de producto no coincide con el vigente, se redirige con `replace` a la URL canónica conservando el contexto de tienda o global, los parámetros de URL y el estado de navegación (RF-21 a RF-24 y RF-29).
- Cambiar el slug de una tienda o el slug de una publicación no rompe los enlaces anteriores: se resuelven y redirigen a la URL vigente (RF-25 y RF-26).
- Un `productRef` en formato `{publicId}` resuelve el detalle en el contexto global o de tienda correspondiente (RF-27).
- Los identificadores con formato UUID en la URL no se resuelven: la tienda se trata como inexistente y la publicación se muestra como no encontrada (RF-30 y RF-31).
- En el detalle dentro de una tienda se valida que la publicación pertenezca al `sellerAccountId` de la tienda resuelta; si no pertenece, se muestra publicación no encontrada y no se aplica el tema (RF-18 a RF-20).
- Se conservan el tema, el logo, la descripción, la búsqueda dentro de la tienda, la paginación, el tamaño de página, los estados existentes y el comportamiento del catálogo global (RF-11 y RF-34 a RF-39).

## Dudas abiertas
Ninguna.
