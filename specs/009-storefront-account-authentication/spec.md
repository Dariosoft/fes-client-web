# Spec 009 — Autenticación de cuenta en el storefront

## Contexto y objetivo
Hoy el storefront solo permite entrar con Google desde el menú de cuenta. Este corte incorpora la autenticación manual completa del comprador: una pantalla pública con inicio de sesión, creación de cuenta, acceso con Google y recuperación de contraseña, además de las pantallas web que abren los enlaces de verificación de correo y de restablecimiento de contraseña. La cuenta se crea de inmediato en estado no verificado, el inicio de sesión queda bloqueado hasta verificar el correo, y un correo existente —creado manualmente o con Google— representa la misma cuenta. El flujo conserva la URL de origen completa para volver a ella al terminar o cancelar, de modo que si nació dentro de la tienda de un vendedor el visitante regresa a esa tienda y su tema se aplica. La lógica de cuentas, tokens, sesiones y envío de correos sigue siendo responsabilidad de `fes-account-api` y `fes-notifications-api`; este repositorio solo presenta las pantallas y consume los contratos públicos de cuenta.

## Usuarios / actores
- Visitante anónimo del storefront que quiere crear una cuenta o iniciar sesión.
- Visitante con cuenta creada manualmente que aún no verificó su correo.
- Visitante con cuenta creada con Google que quiere entrar y, si lo necesita, fijar una contraseña.
- Visitante con sesión iniciada que vuelve desde un enlace de verificación o de restablecimiento.
- Visitante que inicia el flujo dentro de la tienda de un vendedor y debe volver a ella con su tema.

## Historias de usuario
- H1: Como visitante quiero iniciar sesión con mi correo y contraseña para acceder a mi cuenta y volver a donde estaba.
- H2: Como visitante quiero crear una cuenta con mis datos para usar el storefront con mi propia cuenta.
- H3: Como visitante quiero que se me indique que debo verificar mi correo para entender por qué todavía no puedo iniciar sesión.
- H4: Como visitante con verificación pendiente o enlace vencido quiero reenviar el correo de verificación para completar el alta.
- H5: Como visitante quiero entrar con Google desde la nueva pantalla de autenticación para usar mi cuenta de Google.
- H6: Como visitante quiero recuperar mi contraseña si la olvidé para volver a entrar a mi cuenta.
- H7: Como persona con cuenta creada con Google quiero fijar una contraseña mediante recuperación para poder entrar también manualmente.
- H8: Como visitante quiero abrir el enlace del correo de verificación y quedar con la sesión iniciada al volver a la tienda.
- H9: Como visitante quiero abrir el enlace del correo de restablecimiento, elegir una contraseña nueva y quedar con la sesión iniciada al volver.
- H10: Como visitante que inició el flujo en la tienda de un vendedor quiero volver a esa misma tienda con su tema aplicado después de autenticarme.
- H11: Como visitante quiero cancelar el flujo de autenticación para volver a la página donde estaba sin perder mi contexto.
- H12: Como visitante quiero ver mensajes claros y en español cuando algo falla para saber cómo continuar.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: EL SISTEMA reemplazará la acción de inicio de sesión con Google del storefront por una acción Entrar que abra la pantalla de autenticación.
- RF-2: CUANDO el visitante sin sesión activa Entrar desde el header o el menú de cuenta, EL SISTEMA abrirá la pantalla de autenticación conservando la URL actual como `previous_url`.
- RF-3: EL SISTEMA mostrará la pantalla de autenticación con las opciones Iniciar sesión y Crear cuenta.
- RF-4: EL SISTEMA ofrecerá en la pantalla de autenticación la acción Entrar con Google.
- RF-5: EL SISTEMA ofrecerá en la pantalla de autenticación la acción Recuperar contraseña.
- RF-6: EL SISTEMA conservará la URL de origen completa como `previous_url` durante los flujos de inicio de sesión, registro, Google, recuperación, verificación, restablecimiento y cancelación.
- RF-7: EL SISTEMA incluirá en `previous_url` la ruta, los parámetros de búsqueda y el fragmento de la URL de origen.
- RF-8: CUANDO el visitante cancela un flujo de autenticación, EL SISTEMA volverá a `previous_url`.
- RF-9: DONDE no exista `previous_url`, EL SISTEMA usará la portada del storefront como URL de retorno.
- RF-10: EL SISTEMA enviará `previous_url` como `return_to` en los flujos de registro, reenvío de verificación y recuperación de contraseña.
- RF-11: EL SISTEMA no enviará `return_to` en la solicitud de inicio de sesión manual.
- RF-12: EL SISTEMA ofrecerá inicio de sesión manual con correo electrónico y contraseña.
- RF-13: CUANDO el visitante envía el inicio de sesión manual, EL SISTEMA solicitará `POST /accounts/login` con las credenciales indicadas y sin `return_to`.
- RF-14: CUANDO el inicio de sesión manual se completa con éxito, EL SISTEMA redirigirá a `previous_url`.
- RF-15: CUANDO el inicio de sesión manual devuelve `INVALID_CREDENTIALS`, EL SISTEMA mostrará un mensaje de credenciales inválidas sin revelar qué dato falló.
- RF-16: CUANDO el inicio de sesión manual devuelve `EMAIL_NOT_VERIFIED`, EL SISTEMA bloqueará el acceso y mostrará que la cuenta debe verificar el correo.
- RF-17: CUANDO el inicio de sesión manual devuelve `EMAIL_NOT_VERIFIED`, EL SISTEMA ofrecerá reenviar la verificación al correo ingresado.
- RF-18: EL SISTEMA ofrecerá crear cuenta con nombre, apellido, correo electrónico, contraseña, confirmación de contraseña y teléfono opcional.
- RF-19: EL SISTEMA validará en registro y restablecimiento que la contraseña tenga al menos 8 caracteres y mostrará un mensaje en español cuando no lo cumpla.
- RF-20: SI la contraseña y su confirmación no coinciden en registro o restablecimiento, ENTONCES EL SISTEMA mostrará un mensaje en español y no enviará la solicitud.
- RF-21: EL SISTEMA aceptará un teléfono opcional de hasta 30 caracteres, admitiendo dígitos, espacios, `+`, `-` y paréntesis, y validará en la interfaz solo que no supere 30 caracteres.
- RF-22: EL SISTEMA delegará en `account-api` la validación final de la contraseña y del formato del teléfono.
- RF-23: CUANDO el visitante envía el registro, EL SISTEMA solicitará `POST /accounts/register` con los datos indicados y `return_to`.
- RF-24: CUANDO el registro se completa con éxito, EL SISTEMA informará que la cuenta fue creada y que debe verificarse el correo.
- RF-25: CUANDO el registro se completa con éxito, EL SISTEMA no iniciará sesión.
- RF-26: CUANDO el registro se completa con éxito, EL SISTEMA ofrecerá reenviar el correo de verificación.
- RF-27: CUANDO el registro devuelve `EMAIL_ALREADY_EXISTS`, EL SISTEMA avisará que el correo ya tiene una cuenta.
- RF-28: CUANDO el registro devuelve `EMAIL_ALREADY_EXISTS`, EL SISTEMA ofrecerá ir a Iniciar sesión o a Recuperar contraseña.
- RF-29: EL SISTEMA tratará un correo existente creado manualmente o con Google como la misma cuenta en el aviso de correo ya existente.
- RF-30: CUANDO el visitante solicita reenviar la verificación, EL SISTEMA solicitará `POST /accounts/verify-email/resend` con el correo y `return_to`.
- RF-31: CUANDO el reenvío de verificación se acepta, EL SISTEMA mostrará una confirmación de que se enviaron las instrucciones.
- RF-32: MIENTRAS un envío de autenticación está en curso, EL SISTEMA impedirá envíos duplicados y mostrará el estado en curso.
- RF-33: CUANDO el visitante elige Entrar con Google en la pantalla de autenticación, EL SISTEMA lo navegará a `GET /accounts/login/google?return_to={previous_url}`.
- RF-34: SI el flujo de Google regresa al storefront con el indicador de error, ENTONCES EL SISTEMA mostrará el aviso de que no se pudo entrar conservando `previous_url`.
- RF-35: EL SISTEMA ofrecerá recuperar contraseña solicitando el correo electrónico.
- RF-36: CUANDO el visitante solicita recuperar contraseña, EL SISTEMA solicitará `POST /accounts/password/forgot` con el correo y `return_to`.
- RF-37: CUANDO la solicitud de recuperación se acepta con respuesta 202, EL SISTEMA mostrará una confirmación de que se enviaron las instrucciones.
- RF-38: CUANDO la solicitud de recuperación responde 404 porque el correo no existe, EL SISTEMA mostrará el mensaje explícito «No existe una cuenta con ese correo».
- RF-39: CUANDO la solicitud de recuperación responde 404, EL SISTEMA conservará el correo ingresado en el formulario.
- RF-40: EL SISTEMA permitirá usar Recuperar contraseña con cualquier correo, incluidas las cuentas creadas con Google.
- RF-41: EL SISTEMA expondrá la ruta pública `/auth/verify-email?token=...`.
- RF-42: CUANDO se abre `/auth/verify-email` con un token, EL SISTEMA solicitará `POST /accounts/verify-email` con ese token.
- RF-43: MIENTRAS la verificación del correo está en curso, EL SISTEMA mostrará un estado de carga.
- RF-44: CUANDO la verificación del correo se completa con éxito, EL SISTEMA abrirá la sesión de la cuenta según la respuesta de `account-api`.
- RF-45: CUANDO la verificación del correo se completa con éxito, EL SISTEMA redirigirá al `return_to` devuelto por `account-api` o, si no viene, a `previous_url`.
- RF-46: CUANDO la verificación del correo devuelve `INVALID_TOKEN`, EL SISTEMA mostrará que el enlace no es válido.
- RF-47: CUANDO la verificación del correo devuelve `EXPIRED_TOKEN`, EL SISTEMA mostrará que el enlace expiró.
- RF-48: CUANDO la verificación devuelve `INVALID_TOKEN` o `EXPIRED_TOKEN`, EL SISTEMA ofrecerá reenviar la verificación solicitando el correo y conservando la URL de retorno.
- RF-49: SI `/auth/verify-email` se abre sin token, ENTONCES EL SISTEMA mostrará que el enlace no es válido sin llamar a `account-api` y ofrecerá solicitar un nuevo correo de verificación.
- RF-50: EL SISTEMA expondrá la ruta pública `/auth/reset-password?token=...`.
- RF-51: CUANDO se abre `/auth/reset-password` con un token, EL SISTEMA mostrará un formulario para indicar la contraseña nueva y su confirmación.
- RF-52: CUANDO el visitante envía la contraseña nueva, EL SISTEMA solicitará `POST /accounts/password/reset` con el token y la contraseña nueva.
- RF-53: CUANDO el restablecimiento de contraseña se completa con éxito, EL SISTEMA abrirá la sesión de la cuenta según la respuesta de `account-api`.
- RF-54: CUANDO el restablecimiento de contraseña se completa con éxito, EL SISTEMA redirigirá al `return_to` devuelto por `account-api` o, si no viene, a `previous_url`.
- RF-55: CUANDO el restablecimiento devuelve `INVALID_TOKEN`, EL SISTEMA mostrará que el enlace no es válido.
- RF-56: CUANDO el restablecimiento devuelve `EXPIRED_TOKEN`, EL SISTEMA mostrará que el enlace expiró.
- RF-57: CUANDO el restablecimiento devuelve `INVALID_TOKEN` o `EXPIRED_TOKEN`, EL SISTEMA ofrecerá solicitar una nueva recuperación de contraseña conservando la URL de retorno.
- RF-58: SI `/auth/reset-password` se abre sin token, ENTONCES EL SISTEMA mostrará que el enlace no es válido sin llamar a `account-api` y ofrecerá solicitar una nueva recuperación de contraseña.
- RF-59: CUANDO el visitante vuelve al storefront después de iniciar sesión, verificar el correo o restablecer la contraseña, EL SISTEMA reflejará la sesión iniciada.
- RF-60: CUANDO el flujo nació dentro de la tienda de un vendedor, EL SISTEMA volverá a la URL exacta de origen y aplicará el tema de esa tienda conforme a las reglas existentes.
- RF-61: CUANDO una verificación o un restablecimiento se completa y vuelve a la tienda de un vendedor, EL SISTEMA aplicará el tema de esa tienda al volver.
- RF-62: SI una solicitud de autenticación falla por un motivo distinto a los errores traducidos de `account-api`, ENTONCES EL SISTEMA mostrará un mensaje general de error y permitirá reintentar conservando los datos del formulario.
- RF-63: SI una solicitud de envío de correo responde 503 porque no se pudo persistir la solicitud, ENTONCES EL SISTEMA mostrará un mensaje general de error y permitirá reintentar.
- RF-64: EL SISTEMA no guardará contraseñas ni tokens de verificación o restablecimiento en almacenamiento propio del navegador.
- RF-65: EL SISTEMA mantendrá las acciones de sesión y cierre de sesión existentes conforme a la spec 001.

## Requisitos no funcionales
- Todos los textos de interfaz estarán en español, incluidos formularios, acciones, estados de carga, confirmaciones y mensajes de error.
- Los errores `EMAIL_ALREADY_EXISTS`, `EMAIL_NOT_VERIFIED`, `INVALID_CREDENTIALS`, `INVALID_TOKEN` y `EXPIRED_TOKEN` se traducirán a mensajes de interfaz comprensibles.
- La recuperación de contraseña distinguirá explícitamente entre correo no registrado (404) y solicitud aceptada (202) con textos en español.
- La pantalla de autenticación, la verificación y el restablecimiento serán usables y legibles en anchos desde 320 px y en escritorio.
- Los formularios usarán HTML semántico, etiquetas asociadas a cada campo, navegación por teclado, foco visible y anuncio accesible de errores y estados.
- Los controles accionables tendrán un área de interacción de al menos 44 px.
- Se conservará el lenguaje visual actual del storefront; el tema de la tienda se aplicará al volver a una ruta de tienda conforme al comportamiento existente.
- Las pantallas de autenticación, verificación y restablecimiento se integrarán en la SPA sin cambiar el título de la pestaña ni el favicon del navegador.
- La interfaz mostrará estados de carga, éxito y error en cada operación con `account-api`.
- No se expondrá lógica de servidor, secretos ni telemetría en el navegador.
- El storefront solo consumirá los contratos públicos de cuenta indicados en esta spec y los ya utilizados para sesión y cierre de sesión.

## Casos límite
- Registro exitoso: la cuenta queda creada no verificada, no hay sesión y se muestra el mensaje con opción de reenvío (RF-24, RF-25, RF-26).
- Contraseña de menos de 8 caracteres o confirmación distinta en registro o restablecimiento: se informa en español y no se llama a `account-api` (RF-19, RF-20).
- Teléfono vacío u omitido: el registro continúa sin teléfono; un teléfono de más de 30 caracteres se rechaza en la interfaz (RF-21).
- Inicio de sesión de cuenta no verificada: se bloquea, se informa el motivo y se ofrece reenviar la verificación (RF-16, RF-17).
- Inicio de sesión manual exitoso: se vuelve a `previous_url` sin haber enviado `return_to` (RF-11, RF-14).
- Correo ya registrado, tanto manual como de Google: se avisa que la cuenta ya existe y se ofrecen Iniciar sesión y Recuperar contraseña (RF-27, RF-28, RF-29).
- Cuenta creada con Google que usa Recuperar contraseña: sigue el mismo flujo para fijar contraseña (RF-40).
- Credenciales inválidas: mensaje sin detallar si el correo o la contraseña son incorrectos (RF-15).
- Recuperación de contraseña con correo existente: se confirma el envío de instrucciones (RF-37).
- Recuperación de contraseña con correo inexistente (404): se muestra que no existe una cuenta con ese correo y se conserva el email (RF-38, RF-39).
- Enlace de verificación sin token, inválido o vencido: se informa el estado y se ofrece reenviar la verificación (RF-46 a RF-49).
- Enlace de restablecimiento sin token, inválido o vencido: se informa el estado y se ofrece solicitar una nueva recuperación (RF-55 a RF-58).
- Verificación o restablecimiento exitoso con `return_to` devuelto por `account-api`: se redirige a ese destino (RF-45, RF-54).
- Verificación o restablecimiento exitoso sin `return_to`: se usa `previous_url` o la portada como retorno (RF-9, RF-45, RF-54).
- Flujo iniciado en la tienda de un vendedor, incluido detalle o búsqueda: al volver se conserva la URL exacta y se aplica su tema (RF-7, RF-60, RF-61).
- Cancelación del flujo: se vuelve a `previous_url` sin iniciar sesión (RF-8).
- Error de red o del servicio distinto a los errores traducidos: mensaje general, datos conservados y reintento disponible (RF-62).
- Solicitud de correo con respuesta 503: mensaje general de error y reintento disponible sin cambiar el flujo de la UI (RF-63).
- Envíos repetidos mientras una operación está en curso: se evitan envíos duplicados y se muestra el estado (RF-32).
- Apertura directa de `/auth/verify-email` o `/auth/reset-password` sin `previous_url`: el retorno usa `return_to` si existe o la portada (RF-9, RF-45, RF-54).

## Fuera de alcance
- Crear cuentas, validar credenciales, generar o validar tokens o administrar sesiones del lado servidor.
- Implementar la cola RabbitMQ, el outbox o el envío asíncrono de correos.
- Generar plantillas HTML o enviar correos electrónicos; hablar con `fes-notifications-api`.
- Implementar o modificar `fes-account-api`, `fes-notifications-api`, `fes-panel-api`, `fes-panel-web` o `fes-infra`.
- Implementar el registro y las pantallas de autenticación del panel (`fes-panel-web`).
- Integrarse directamente con Google desde el navegador; el flujo Google sigue delegado en `account-api`.
- Guardar credenciales, tokens o sesiones propias en el navegador.
- Autenticación con Keycloak u otros métodos no descritos en esta spec.
- Cambiar el comportamiento del catálogo, carrito, pedidos, pagos, búsqueda o temas más allá de conservar el retorno y aplicar el tema existente.
- Rediseñar el lenguaje visual del storefront.
- Cambiar el título de la pestaña o el favicon del navegador.

## Criterios de finalización
- Todos los RF verificables están implementados y cubiertos por sus comprobaciones.
- Demostración manual: la acción Entrar abre la pantalla de autenticación; se puede crear una cuenta no verificada, ver el aviso y reenviar la verificación; el inicio de sesión de esa cuenta queda bloqueado hasta verificar.
- Demostración manual: las validaciones de contraseña mínima de 8 caracteres y confirmación coincidente funcionan en registro y restablecimiento, y el teléfono opcional de hasta 30 caracteres funciona en registro.
- Demostración manual: el inicio de sesión manual exitoso (sin `return_to`), el registro con correo existente, las credenciales inválidas y el flujo Google muestran los mensajes traducidos correspondientes.
- Demostración manual: los enlaces `/auth/verify-email?token=...` y `/auth/reset-password?token=...` abren sus pantallas, llaman a `account-api`, informan enlaces inválidos o vencidos, y al completarse abren sesión y vuelven al `return_to` o `previous_url`.
- Demostración manual: un flujo iniciado dentro de la tienda de un vendedor vuelve a esa URL exacta con su tema aplicado; cancelar vuelve a la URL de origen.
- Demostración manual: Recuperar contraseña confirma el envío con 202, muestra «No existe una cuenta con ese correo» con 404 conservando el email, y funciona también para una cuenta creada con Google.
- Comprobación de accesibilidad y responsive en 320 px y escritorio: formularios etiquetados, teclado, foco visible, errores anunciados y áreas de interacción de al menos 44 px.
- Comprobación de alcance: no se añaden llamadas a `notifications-api` ni a otros servicios; no se almacenan contraseñas ni tokens en el navegador; sesión y cierre de sesión siguen funcionando.

## Decisiones resueltas
- ~~[NECESITA ACLARACIÓN: ¿qué reglas de validación de contraseña debe aplicar la interfaz al crear cuenta y al restablecerla (longitud mínima, complejidad y confirmación de contraseña), o se delega toda validación en `account-api`?]~~
  - Respuesta: `account-api` exige entre 8 y 128 caracteres sin requisitos de complejidad. La UI valida mínimo 8 con mensaje en español, no aplica requisitos de complejidad y agrega un campo de confirmación/repetir contraseña en registro y restablecimiento; la validación final es del backend.
- ~~[NECESITA ACLARACIÓN: ¿qué reglas debe aplicar la interfaz al campo teléfono opcional?]~~
  - Respuesta: el teléfono es opcional, de máximo 30 caracteres, y admite dígitos, espacios, `+`, `-` y paréntesis; la UI valida opcional y máximo 30, y el backend decide el formato final.
- ~~[NECESITA ACLARACIÓN: ¿qué debe mostrar la recuperación de contraseña cuando el correo no existe?]~~
  - Respuesta: `POST /accounts/password/forgot` responde 404 explícito si el correo no existe; la UI muestra un mensaje explícito como «No existe una cuenta con ese correo» y conserva el email. El 202 de correo existente muestra la confirmación de instrucciones enviadas. Se abandona el mensaje neutro.
- ~~[NECESITA ACLARACIÓN: ¿en qué flujos se envía `return_to` y cómo vuelve el inicio de sesión manual?]~~
  - Respuesta: `return_to` se envía solo en registro, reenvío de verificación y recuperación de contraseña; el login manual no envía `return_to` y conserva `previous_url` localmente para volver. Google sigue usando `return_to` en la URL del login Google. Verificar y restablecer usan el `return_to` devuelto por `account-api` o `previous_url`.
- ~~[NECESITA ACLARACIÓN: ¿qué datos envía cada solicitud de correo y registro?]~~
  - Respuesta: el reenvío de verificación envía email + `return_to`; el registro envía los datos + `return_to`; la recuperación envía email + `return_to`.
- ~~[NECESITA ACLARACIÓN: ¿cómo impacta el envío asíncrono de correos con RabbitMQ y outbox?]~~
  - Respuesta: la UI no cambia su flujo; solo maneja errores generales o 503 si no se pudo persistir la solicitud.
- ~~[NECESITA ACLARACIÓN: ¿cómo se conserva `previous_url` y el tema al volver a una tienda de vendedor?]~~
  - Respuesta: se mantiene `previous_url` completa (ruta, query y fragmento) y, si el flujo nació en tienda de vendedor, se vuelve a esa URL con su tema. Se conservan las reglas de acceso, sesión y logout existentes.

## Dudas abiertas
- Ninguna.
