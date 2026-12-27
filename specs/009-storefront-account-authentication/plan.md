# Plan 009 — Autenticación de cuenta en el storefront

Plan técnico para `client-web` en la rama `009/feat-storefront-account-authentication`. Implementa `specs/009-storefront-account-authentication/spec.md` sin modificar código en esta fase documental. Consume únicamente los contratos públicos de `fes-account-api` bajo `VITE_API_BASE_URL`; no habla con `fes-notifications-api` ni implementa lógica de servidor.

## Objetivo

Reemplazar la entrada directa con Google por una pantalla pública de autenticación con inicio de sesión manual, registro, acceso con Google y recuperación de contraseña, más las rutas `/auth/verify-email` y `/auth/reset-password`. La UI valida reglas básicas en español, conserva `previous_url` completa y delega la validación final, tokens, sesiones y correos a `account-api`. El retorno a una tienda de vendedor reutiliza el mecanismo existente de `ShopScope` y tema para aplicar el tema al volver.

## Arquitectura actual relevante

- SPA con React 19, TypeScript estricto, `react-router-dom` 7 y Tailwind CSS 4.
- `src/app/routes.tsx` declara `Layout` como ruta padre y vistas hijas; `Layout` mantiene header global, `AccountSession`, carrito y `<Outlet />`.
- `src/app/shared/api/account/` centraliza paths, parámetros, DTOs y clientes del dominio de cuenta.
- `AccountSession` conserva el estado de sesión (`loading`, `anonymous`, `authenticated`, `unreachable`), `GET /accounts/session`, `POST /accounts/logout` y el manejo de `login_error`.
- `src/app/shared/lib/shop-theme/` y `src/app/shared/lib/storefront-urls/` resuelven tema y URLs de tienda.
- `ShopScope` resuelve la tienda al entrar por `/shop/:shopSlug` y aplica el tema mediante el contexto de `Layout`.

## Arquitectura propuesta

```text
src/app/
├── routes.tsx
├── shared/
│   ├── api/account/
│   │   ├── constants.ts                    # paths, parámetros y códigos de error de cuenta
│   │   ├── types.ts                        # DTOs de solicitudes y respuestas
│   │   ├── get-session/                    # existente
│   │   ├── post-logout/                    # existente
│   │   ├── build-google-login-url/         # existente, reutilizado por Auth
│   │   ├── post-login/                     # POST /accounts/login
│   │   ├── post-register/                  # POST /accounts/register
│   │   ├── post-forgot-password/           # POST /accounts/password/forgot
│   │   ├── post-reset-password/            # POST /accounts/password/reset
│   │   ├── post-verify-email/              # POST /accounts/verify-email
│   │   └── post-resend-verification/       # POST /accounts/verify-email/resend
│   ├── components/
│   │   ├── AccountSession/                 # ajusta Entrar; conserva sesión y logout
│   │   ├── PasswordFields/                 # contraseña + confirmación con validación reutilizable
│   │   └── ResendVerification/             # reenvío de verificación reutilizable
│   └── lib/
│       ├── auth-return-url/                # leer/conservar previous_url y resolver retorno
│       ├── auth-validation/                # contraseña, confirmación y teléfono
│       └── auth-error-messages/            # traducción de errores a textos en español
└── views/
    ├── Auth/
    │   ├── Auth.tsx                        # pantalla pública de autenticación
    │   ├── Auth.test.tsx
    │   ├── constants.ts
    │   └── components/
    │       ├── LoginForm.tsx
    │       ├── RegisterForm.tsx
    │       ├── ForgotPasswordForm.tsx
    │       └── GoogleLoginButton.tsx
    ├── VerifyEmail/
    │   ├── VerifyEmail.tsx                 # ruta /auth/verify-email
    │   └── VerifyEmail.test.tsx
    └── ResetPassword/
        ├── ResetPassword.tsx               # ruta /auth/reset-password
        └── ResetPassword.test.tsx
```

Responsabilidades:

| Área | Responsabilidad |
| --- | --- |
| `routes.tsx` | Registrar `/auth`, `/auth/verify-email` y `/auth/reset-password` dentro de `Layout`. |
| `views/Auth` | Orquestar modos Iniciar sesión, Crear cuenta y Recuperar contraseña, y la acción Entrar con Google. |
| `views/VerifyEmail` | Leer `token`, llamar a `postVerifyEmail`, mostrar carga/éxito/error y decidir el retorno. |
| `views/ResetPassword` | Leer `token`, mostrar formulario de contraseña nueva y confirmación, llamar a `postResetPassword` y decidir el retorno. |
| `shared/components/PasswordFields` | Presentar y validar contraseña y confirmación en registro y restablecimiento. |
| `shared/components/ResendVerification` | Solicitar correo y enviar `POST /accounts/verify-email/resend` con `return_to`. |
| `shared/lib/auth-return-url` | Conservar la URL completa (ruta, query y fragmento) y resolver `return_to` o `previous_url` con fallback a `/`. |
| `shared/lib/auth-validation` | Reglas de longitud mínima 8, coincidencia de confirmación y teléfono máximo 30. |
| `shared/lib/auth-error-messages` | Traducir códigos HTTP y de negocio a mensajes comprensibles en español. |
| `shared/api/account` | Único lugar con paths, parámetros, DTOs, `fetch` y validación de respuestas. |

## Rutas y navegación

- `/auth`: pantalla pública con opciones Iniciar sesión, Crear cuenta, Entrar con Google y Recuperar contraseña.
- `/auth/verify-email?token=...`: verificación de correo por token.
- `/auth/reset-password?token=...`: restablecimiento de contraseña por token.

Las tres rutas se renderizan dentro de `Layout` para conservar el chrome global. `AccountSession` deja de navegar directo a Google: la acción Entrar navega a `/auth` pasando la URL actual completa como `previous_url` mediante estado de navegación y parámetro interno de la pantalla. `Auth` conserva `previous_url` en su estado local durante los cambios de modo y lo propaga a registro, reenvío de verificación y recuperación; no lo envía en `POST /accounts/login`.

Para volver a `previous_url` o al destino devuelto por `account-api` se usa navegación completa del navegador (`window.location.assign`), de modo que al recargar la SPA se repita `GET /accounts/session` y, si la URL pertenece a `/shop/:shopSlug`, `ShopScope` cargue la tienda y aplique su tema.

**Cubre:** RF-1 a RF-9, RF-14, RF-45, RF-54, RF-59 a RF-61.

## `previous_url` y `return_to`

| Flujo | `previous_url` | Se envía `return_to` | Retorno |
| --- | --- | --- | --- |
| Entrar desde header/menú | URL actual completa | No aplica | — |
| Cancelar flujo | Conservada en estado local | No aplica | `previous_url` |
| Login manual | Conservada localmente | No | `previous_url` |
| Registro | Conservada localmente y enviada | Sí, en el cuerpo | Confirmación en pantalla; sin sesión |
| Reenvío de verificación | Conservada en `ResendVerification` | Sí, en el cuerpo | Confirmación de instrucciones |
| Recuperación de contraseña | Conservada localmente y enviada | Sí, en el cuerpo | Confirmación 202 o error 404 con email conservado |
| Google | Conservada localmente | Sí, en URL `?return_to=` | Redirect de `account-api` al origen |
| Verificación de correo | Leída de estado/query si existe | Lo devuelve `account-api` | `return_to` devuelto, si no `previous_url`, si no `/` |
| Restablecimiento | Leída de estado/query si existe | Lo devuelve `account-api` | `return_to` devuelto, si no `previous_url`, si no `/` |

`auth-return-url` construye `previous_url` con `pathname + search + hash`, la decodifica solo al usarla como URL de retorno y aplica `/` como fallback. No guarda contraseñas ni tokens en `localStorage`, `sessionStorage` ni cookies propias.

**Cubre:** RF-2, RF-6 a RF-11, RF-23, RF-33, RF-34, RF-45, RF-54, RF-60, RF-64.

## Contratos con `account-api`

Todos los clientes viven en `src/app/shared/api/account/`, usan `getApiBaseUrl()` y `credentials: 'include'` cuando corresponde. Los DTOs y códigos de error se declaran en `constants.ts`/`types.ts`; las respuestas se validan antes de usarse.

| Operación | Método y path | Cuerpo / parámetros | Respuestas y manejo |
| --- | --- | --- | --- |
| Iniciar sesión | `POST /accounts/login` | `{ email, password }`; sin `return_to` | Éxito: sesión abierta por cookie; se navega a `previous_url`. `INVALID_CREDENTIALS`: mensaje sin detallar el dato. `EMAIL_NOT_VERIFIED`: bloqueo con opción de reenvío. |
| Registro | `POST /accounts/register` | `{ name, surname, email, password, phone?, return_to }` | Éxito: mensaje de cuenta creada no verificada, sin sesión, con reenvío. `EMAIL_ALREADY_EXISTS`: aviso con accesos a Iniciar sesión y Recuperar contraseña. |
| Reenviar verificación | `POST /accounts/verify-email/resend` | `{ email, return_to }` | Éxito: confirmación de instrucciones enviadas. `503` u otro error general: mensaje general y reintento. |
| Recuperar contraseña | `POST /accounts/password/forgot` | `{ email, return_to }` | `202`: confirmación de instrucciones enviadas. `404`: mensaje explícito «No existe una cuenta con ese correo» conservando el email. `503` u otro error: mensaje general y reintento. |
| Verificar correo | `POST /accounts/verify-email` | `{ token }` | Éxito: sesión abierta por cookie y `return_to` opcional en respuesta; se navega al destino resuelto. `INVALID_TOKEN`/`EXPIRED_TOKEN`: mensaje y reenvío con URL de retorno conservada. |
| Restablecer contraseña | `POST /accounts/password/reset` | `{ token, password }` | Éxito: sesión abierta por cookie y `return_to` opcional en respuesta; se navega al destino resuelto. `INVALID_TOKEN`/`EXPIRED_TOKEN`: mensaje y nueva recuperación con URL de retorno conservada. |
| Entrar con Google | `GET /accounts/login/google?return_to=...` | `return_to` codificado con `previous_url` | Navegación completa; se reutiliza `buildGoogleLoginUrl`. |
| Consultar sesión / Salir | `GET /accounts/session`, `POST /accounts/logout` | Sin cambios | Se conserva el comportamiento de la spec 001. |

Reglas de retorno: la verificación y el restablecimiento usan el `return_to` devuelto por `account-api` si viene informado; en su defecto usan el `previous_url` leído localmente y, en último término, `/`. El login manual nunca envía `return_to`; su retorno es la `previous_url` local. El registro, reenvío y recuperación envían `return_to` en el cuerpo, no en la URL.

**Cubre:** RF-10, RF-11, RF-13, RF-15 a RF-17, RF-23 a RF-28, RF-30, RF-31, RF-33, RF-34, RF-36 a RF-40, RF-42, RF-44, RF-45, RF-52, RF-53, RF-54, RF-65.

## Validaciones de formularios

- **Contraseña (registro y restablecimiento):** mínimo 8 caracteres; sin requisitos de complejidad. Si no cumple, `PasswordFields` muestra un mensaje en español y no se llama a `account-api`. La longitud máxima de 128 y cualquier regla adicional quedan en la validación final de `account-api`.
- **Confirmación de contraseña:** campo obligatorio en registro y restablecimiento; si no coincide con la contraseña, se muestra un mensaje en español y no se envía la solicitud. En `POST /accounts/password/reset` y `POST /accounts/register` se envía solo el campo `password`.
- **Teléfono (registro):** opcional. Si se informa, máximo 30 caracteres; se admiten dígitos, espacios, `+`, `-` y paréntesis. La UI solo valida longitud máxima y deja el formato final a `account-api`. El campo vacío se omite del cuerpo.
- **Campos de registro:** nombre, apellido y correo electrónico como datos del formulario; la validación final de formato de correo y demás reglas pertenece a `account-api`.

La lógica vive en `shared/lib/auth-validation/` para compartirla entre `views/Auth` y `views/ResetPassword` sin imports privados entre vistas.

**Cubre:** RF-18 a RF-22, RF-51.

## Experiencia, estados y accesibilidad

- `views/Auth` muestra los modos Iniciar sesión, Crear cuenta y Recuperar contraseña con estado local, botones Entrar con Google y Cancelar. Cancelar navega a `previous_url`.
- Cada formulario presenta estados de envío en curso deshabilitando envíos duplicados, errores accesibles con `role="alert"` y estados de éxito o confirmación con `aria-live`.
- Tras login exitoso se navega a `previous_url`; tras registro exitoso se muestra la confirmación con la acción de reenvío disponible; tras recuperación `202` se muestra confirmación y tras `404` se conserva el email ingresado.
- Con `EMAIL_NOT_VERIFIED` o tras registro exitoso se reutiliza `ResendVerification`, que pide o conserva el correo y envía `email + return_to`.
- En registro con `EMAIL_ALREADY_EXISTS` se ofrecen accesos a Iniciar sesión y Recuperar contraseña; el aviso no distingue si la cuenta nació manualmente o con Google.
- `views/VerifyEmail` y `views/ResetPassword` muestran carga al llamar a `account-api`, mensajes para `INVALID_TOKEN`/`EXPIRED_TOKEN`, estado sin token sin llamar a la API y acciones para solicitar un nuevo correo de verificación o una nueva recuperación.
- Los formularios usan HTML semántico, `label` asociado, foco visible, navegación por teclado, áreas táctiles de al menos 44 px y diseño responsive desde 320 px. Se conserva el lenguaje visual actual y el tratamiento de tema de `Layout`.
- Los mensajes de error generales y 503 cubren fallos de red o de servicio no traducidos; se conservan los datos del formulario y se permite reintentar.

**Cubre:** RF-3 a RF-5, RF-8, RF-15 a RF-17, RF-20, RF-24 a RF-29, RF-32, RF-34, RF-35, RF-38, RF-39, RF-43, RF-46 a RF-51, RF-55 a RF-58, RF-62, RF-63.

## Correos asíncronos y errores 503

El envío de correos se delega en `account-api` con RabbitMQ y outbox; la UI no consulta estado de envío, no sondea ni llama a `notifications-api`. Su único cambio es interpretar `503` (solicitud no persistida) como error general con opción de reintentar, y distinguir `202` de `404` en recuperación de contraseña.

**Cubre:** RF-31, RF-37 a RF-39, RF-63.

## Sesión, retorno y tema

- `GET /accounts/session` y `POST /accounts/logout` permanecen sin cambios; `AccountSession` sigue reflejando sesión anónima o autenticada y mostrando avisos de error de Google.
- Al volver tras login, verificación o restablecimiento con navegación completa, `useAccountSession` vuelve a consultar la sesión y la UI muestra el estado autenticado.
- La `previous_url` incluye ruta, query y fragmento. Si corresponde a `/shop/:shopSlug` o a un detalle de tienda, la recarga entra por `ShopScope`, que resuelve la tienda y aplica su tema conforme al comportamiento existente; no se duplica lógica de tema en las vistas de autenticación.

**Cubre:** RF-6, RF-7, RF-14, RF-45, RF-54, RF-59 a RF-61, RF-65.

## Estrategia de archivos y tests

- Vistas de ruta bajo `src/app/views/<ViewName>/` con su definición en la raíz y componentes privados en `components/` si el conjunto lo justifica.
- Componentes reutilizables de autenticación bajo `src/app/shared/components/`.
- Clientes HTTP y DTOs centralizados en `src/app/shared/api/account/`; las vistas no contienen `fetch` ni paths.
- Utilidades no React bajo `src/app/shared/lib/` con tests colocados.
- Tests directos por cliente API: URL, método, credenciales, cuerpo enviado, ausencia de `return_to` en login, validación de respuesta y errores (`EMAIL_ALREADY_EXISTS`, `EMAIL_NOT_VERIFIED`, `INVALID_CREDENTIALS`, `INVALID_TOKEN`, `EXPIRED_TOKEN`, `404`, `503`, red).
- Tests directos de `auth-validation` y `auth-return-url` cubriendo límites 8/128, confirmación, teléfono 30, path+query+hash y fallback `/`.
- Tests de componentes/vistas para cada modo de `Auth`, reenvío, verificación, restablecimiento, errores, estados de carga, cancelación, preservación de datos y retorno a tienda.
- Tests de integración de `routes.tsx` para las rutas públicas `/auth`, `/auth/verify-email` y `/auth/reset-password`.
- Actualización de tests existentes de `AccountSession`, `Layout`, `Storefront` y tienda para reflejar que Entrar navega a `/auth` conservando la URL.
- Comandos de cierre previstos para la fase de implementación: `npm test` y `npm run verify`; se exige cobertura mínima de 90 % de líneas.

## Fuera de alcance

- Implementar o modificar `account-api`, `notifications-api`, `catalog-api`, `order-api`, `payment-api`, `panel-api`, `panel-web` o `infra`.
- Implementar RabbitMQ, outbox, plantillas HTML o envío real de correos.
- Integración directa con Google desde el navegador.
- Almacenar contraseñas, tokens o sesiones propias en el navegador.
- Rediseñar el lenguaje visual, el título de la pestaña o el favicon.
- Cambiar catálogo, carrito, pedidos, pagos, búsqueda o temas más allá de conservar el retorno y aplicar el tema existente.

## Matriz de cobertura RF

| RF | Cobertura técnica |
| --- | --- |
| RF-1 | `AccountSession` navega a `/auth`; se retira el acceso directo a Google del header/menú. |
| RF-2 | Entrar captura `window.location.href` completa y la pasa como `previous_url` a `Auth`. |
| RF-3 | `Auth` con modos Iniciar sesión y Crear cuenta. |
| RF-4 | `GoogleLoginButton` dentro de `Auth`. |
| RF-5 | Modo Recuperar contraseña dentro de `Auth`. |
| RF-6 | `auth-return-url` conserva `previous_url` en todos los flujos y en `Auth`. |
| RF-7 | Construcción de `previous_url` con `pathname + search + hash`. |
| RF-8 | Acción Cancelar navega a `previous_url`. |
| RF-9 | `auth-return-url` aplica `/` cuando falta `previous_url` y retorno. |
| RF-10 | `postRegister`, `postResendVerification` y `postForgotPassword` envían `return_to` en el cuerpo. |
| RF-11 | `postLogin` no incluye `return_to`. |
| RF-12 | `LoginForm` con correo y contraseña. |
| RF-13 | `postLogin` llama a `POST /accounts/login` con `{ email, password }`. |
| RF-14 | `LoginForm` navega a `previous_url` tras éxito. |
| RF-15 | `auth-error-messages` traduce `INVALID_CREDENTIALS` sin detallar el dato. |
| RF-16 | `auth-error-messages` traduce `EMAIL_NOT_VERIFIED` y bloquea el acceso. |
| RF-17 | `LoginForm` ofrece `ResendVerification` con el correo ingresado. |
| RF-18 | `RegisterForm` con nombre, apellido, correo, contraseña, confirmación y teléfono opcional. |
| RF-19 | `auth-validation` y `PasswordFields` validan mínimo 8 con mensaje en español. |
| RF-20 | `PasswordFields` valida coincidencia de confirmación e impide el envío. |
| RF-21 | `auth-validation` valida teléfono opcional y máximo 30 caracteres. |
| RF-22 | `postRegister` y `postResetPassword` delegan la validación final en `account-api`. |
| RF-23 | `postRegister` envía los datos del formulario y `return_to`. |
| RF-24 | `RegisterForm` muestra confirmación de cuenta creada pendiente de verificación. |
| RF-25 | Tras registro no se abre sesión ni se navega como autenticado. |
| RF-26 | El éxito de registro muestra `ResendVerification`. |
| RF-27 | `postRegister` y `auth-error-messages` manejan `EMAIL_ALREADY_EXISTS`. |
| RF-28 | El aviso de correo existente ofrece Iniciar sesión y Recuperar contraseña. |
| RF-29 | El mensaje de correo existente es único para cuentas manuales y de Google. |
| RF-30 | `postResendVerification` envía `{ email, return_to }`. |
| RF-31 | `ResendVerification` muestra confirmación de instrucciones enviadas. |
| RF-32 | Formularios y `ResendVerification` bloquean envíos duplicados y muestran estado en curso. |
| RF-33 | `GoogleLoginButton` llama a `buildGoogleLoginUrl(previousUrl)`. |
| RF-34 | `AccountSession` y `Auth` muestran aviso de error de Google conservando `previous_url`. |
| RF-35 | `ForgotPasswordForm` solicita el correo. |
| RF-36 | `postForgotPassword` envía `{ email, return_to }`. |
| RF-37 | `ForgotPasswordForm` confirma instrucciones enviadas ante `202`. |
| RF-38 | `postForgotPassword` distingue `404` y la UI muestra «No existe una cuenta con ese correo». |
| RF-39 | `ForgotPasswordForm` conserva el email tras `404`. |
| RF-40 | `ForgotPasswordForm` no restringe correos de cuentas Google. |
| RF-41 | Ruta pública `/auth/verify-email` en `routes.tsx`. |
| RF-42 | `VerifyEmail` y `postVerifyEmail` envían `POST /accounts/verify-email` con `{ token }`. |
| RF-43 | `VerifyEmail` muestra estado de carga durante la llamada. |
| RF-44 | Tras éxito, la sesión por cookie se refleja al recargar con `getSession`. |
| RF-45 | `VerifyEmail` resuelve `return_to` de respuesta, luego `previous_url`, luego `/`. |
| RF-46 | `VerifyEmail` muestra mensaje de `INVALID_TOKEN`. |
| RF-47 | `VerifyEmail` muestra mensaje de `EXPIRED_TOKEN`. |
| RF-48 | `VerifyEmail` ofrece `ResendVerification` conservando la URL de retorno. |
| RF-49 | `VerifyEmail` sin token muestra enlace inválido sin llamar a la API y ofrece reenvío. |
| RF-50 | Ruta pública `/auth/reset-password` en `routes.tsx` y `constants.ts`. |
| RF-51 | `ResetPassword` muestra `PasswordFields` con contraseña nueva y confirmación. |
| RF-52 | `postResetPassword` envía `{ token, password }`. |
| RF-53 | Tras éxito, la sesión por cookie se refleja al recargar con `getSession`. |
| RF-54 | `ResetPassword` resuelve `return_to` de respuesta, luego `previous_url`, luego `/`. |
| RF-55 | `ResetPassword` muestra mensaje de `INVALID_TOKEN`. |
| RF-56 | `ResetPassword` muestra mensaje de `EXPIRED_TOKEN`. |
| RF-57 | `ResetPassword` ofrece nueva recuperación conservando la URL de retorno. |
| RF-58 | `ResetPassword` sin token muestra enlace inválido sin llamar a la API y ofrece nueva recuperación. |
| RF-59 | `window.location.assign` provoca recarga y `useAccountSession` consulta la sesión. |
| RF-60 | Retorno por URL exacta a `/shop/...`; `ShopScope` aplica tema existente. |
| RF-61 | Mismo retorno completo tras verificación y restablecimiento. |
| RF-62 | `auth-error-messages` y formularios muestran error general, conservan datos y permiten reintentar. |
| RF-63 | `postForgotPassword` y `postResendVerification` tratan `503` como error general reintentable. |
| RF-64 | `auth-return-url` no persiste credenciales ni tokens en almacenamiento del navegador. |
| RF-65 | Se conservan `getSession`, `postLogout`, `useAccountSession` y las acciones de sesión actuales. |
