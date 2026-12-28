# Tasks 009 — Autenticación de cuenta en el storefront

Plan de tareas paso a paso derivado de `specs/009-storefront-account-authentication/spec.md` y `specs/009-storefront-account-authentication/plan.md`. Todas las tareas quedan pendientes hasta la implementación.

## Contratos y utilidades base

- [x] **T1.** Extender `src/app/shared/api/account/constants.ts` y `types.ts` con paths y parámetros de login, registro, recuperación, restablecimiento, verificación y reenvío, y con los DTOs/códigos de error de la spec.
  **RF:** RF-10, RF-11, RF-13, RF-23, RF-30, RF-36, RF-42, RF-52
  **Done when:** existen constantes tipadas para `/accounts/login`, `/accounts/register`, `/accounts/password/forgot`, `/accounts/password/reset`, `/accounts/verify-email`, `/accounts/verify-email/resend`, `return_to` y los códigos de error; los clientes no hardcodean strings.

- [x] **T2.** Implementar y probar `shared/api/account/post-login/` con `POST /accounts/login`, `credentials: 'include'`, cuerpo `{ email, password }` y sin `return_to`.
  **RF:** RF-11, RF-12, RF-13, RF-15, RF-16
  **Done when:** los tests verifican URL, método, credenciales, ausencia de `return_to`, propagación de `INVALID_CREDENTIALS` y `EMAIL_NOT_VERIFIED` y rechazo de respuestas inválidas.

- [x] **T3.** Implementar y probar `shared/api/account/post-register/` con `POST /accounts/register`, cuerpo `{ name, surname, email, password, phone?, return_to }` y manejo de `EMAIL_ALREADY_EXISTS`.
  **RF:** RF-10, RF-23, RF-24, RF-27, RF-29
  **Done when:** el teléfono vacío se omite, `return_to` se envía en el cuerpo y los tests cubren éxito, conflicto de correo existente y error de red/HTTP.

- [x] **T4.** Implementar y probar `shared/api/account/post-forgot-password/` con `POST /accounts/password/forgot`, cuerpo `{ email, return_to }`, distinguiendo respuesta `202`, `404` y `503`.
  **RF:** RF-10, RF-36, RF-37, RF-38, RF-63
  **Done when:** los tests diferencian `202` aceptado, `404` correo inexistente y `503` como error general persistible en reintento.

- [x] **T5.** Implementar y probar `shared/api/account/post-verify-email/` con `POST /accounts/verify-email`, cuerpo `{ token }`, respuesta de `return_to` opcional y errores `INVALID_TOKEN`/`EXPIRED_TOKEN`.
  **RF:** RF-42, RF-44, RF-45, RF-46, RF-47
  **Done when:** los tests verifican el token enviado, la extracción opcional de `return_to` y la propagación de ambos errores de token.

- [x] **T6.** Implementar y probar `shared/api/account/post-reset-password/` con `POST /accounts/password/reset`, cuerpo `{ token, password }`, respuesta de `return_to` opcional y errores `INVALID_TOKEN`/`EXPIRED_TOKEN`.
  **RF:** RF-52, RF-53, RF-54, RF-55, RF-56
  **Done when:** los tests verifican que solo se envía `password` sin confirmación, la extracción opcional de `return_to` y la propagación de errores de token.

- [x] **T7.** Implementar y probar `shared/api/account/post-resend-verification/` con `POST /accounts/verify-email/resend`, cuerpo `{ email, return_to }` y manejo de `503`.
  **RF:** RF-10, RF-30, RF-31, RF-63
  **Done when:** los tests verifican email y `return_to` en el cuerpo, éxito y error general/`503`.

- [x] **T8.** Implementar y probar `shared/lib/auth-return-url/` para capturar y conservar `previous_url` completa y resolver `return_to` devuelto, `previous_url` local o `/`.
  **RF:** RF-2, RF-6, RF-7, RF-8, RF-9, RF-45, RF-54, RF-60, RF-61, RF-64
  **Done when:** los tests cubren ruta+query+fragmento, cancelación, fallback `/`, prioridad de `return_to` devuelto y ausencia de persistencia de tokens o contraseñas.

- [x] **T9.** Implementar y probar `shared/lib/auth-validation/` con contraseña mínima 8, confirmación coincidente y teléfono opcional máximo 30.
  **RF:** RF-19, RF-20, RF-21, RF-22
  **Done when:** los tests cubren límites 7/8, confirmación distinta, teléfono vacío, 30 y 31 caracteres, y mensajes en español.

- [x] **T10.** Implementar y probar `shared/lib/auth-error-messages/` para traducir códigos de negocio, `404`, `503` y errores generales a mensajes en español.
  **RF:** RF-15, RF-16, RF-27, RF-29, RF-38, RF-40, RF-46, RF-47, RF-55, RF-56, RF-62, RF-63
  **Done when:** cada código o estado tiene un mensaje verificable, incluido «No existe una cuenta con ese correo», y el error general no muestra detalles técnicos.

## Componentes compartidos

- [x] **T11.** Implementar y probar `shared/components/PasswordFields/` con campos contraseña y confirmación, validación accesible y bloqueo de envío inválido.
  **RF:** RF-18, RF-19, RF-20, RF-51
  **Done when:** registro y restablecimiento pueden reutilizar el componente; errores se anuncian con `role="alert"` y no se llama a la API si falla la validación.

- [x] **T12.** Implementar y probar `shared/components/ResendVerification/` que solicita o reutiliza correo, envía `email + return_to`, evita duplicados y muestra confirmación o error general/`503`.
  **RF:** RF-17, RF-26, RF-30, RF-31, RF-32, RF-48, RF-49, RF-57, RF-58, RF-63
  **Done when:** el componente funciona desde login no verificado, registro exitoso y enlaces inválidos/vencidos, conservando la URL de retorno.

- [x] **T13.** Implementar y probar `views/Auth/components/GoogleLoginButton.tsx` reutilizando `buildGoogleLoginUrl(previous_url)`.
  **RF:** RF-4, RF-33, RF-34
  **Done when:** el clic navega a `GET /accounts/login/google?return_to={previous_url}` codificado y el aviso de error de Google conserva `previous_url`.

## Formularios y vistas

- [x] **T14.** Implementar y probar `views/Auth/components/LoginForm.tsx` con envío a `POST /accounts/login` sin `return_to`, retorno a `previous_url`, errores traducidos y reenvío cuando `EMAIL_NOT_VERIFIED`.
  **RF:** RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17, RF-32, RF-62
  **Done when:** éxito navega a `previous_url`, `INVALID_CREDENTIALS` no revela el dato fallido y `EMAIL_NOT_VERIFIED` bloquea y ofrece reenvío.

- [x] **T15.** Implementar y probar `views/Auth/components/RegisterForm.tsx` con nombre, apellido, correo, `PasswordFields`, teléfono opcional y envío de datos + `return_to`.
  **RF:** RF-10, RF-18, RF-19, RF-20, RF-21, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27, RF-28, RF-29, RF-32, RF-62
  **Done when:** éxito muestra confirmación sin sesión y reenvío; `EMAIL_ALREADY_EXISTS` muestra aviso único con accesos a Iniciar sesión y Recuperar contraseña.

- [x] **T16.** Implementar y probar `views/Auth/components/ForgotPasswordForm.tsx` con correo y `return_to`, confirmación `202`, mensaje explícito `404` conservando email y error general/`503`.
  **RF:** RF-10, RF-32, RF-35, RF-36, RF-37, RF-38, RF-39, RF-40, RF-62, RF-63
  **Done when:** `202` muestra instrucciones enviadas, `404` muestra «No existe una cuenta con ese correo» sin borrar el email y `503` permite reintentar.

- [x] **T17.** Implementar y probar `views/Auth/Auth.tsx` con modos Iniciar sesión, Crear cuenta, Recuperar contraseña, acción Google y Cancelar conservando `previous_url`.
  **RF:** RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-34, RF-62
  **Done when:** se alterna entre modos sin perder `previous_url`, Cancelar vuelve a la URL completa y los modos montan sus formularios y avisos accesibles.

- [x] **T18.** Implementar y probar `views/VerifyEmail/VerifyEmail.tsx` para `/auth/verify-email?token=...`, carga, éxito con redirección resuelta, `INVALID_TOKEN`, `EXPIRED_TOKEN` y ausencia de token.
  **RF:** RF-41, RF-42, RF-43, RF-44, RF-45, RF-46, RF-47, RF-48, RF-49
  **Done when:** con token llama a la API y redirige a `return_to`/`previous_url`/`/`; sin token no llama a la API y ofrece reenvío.

- [x] **T19.** Implementar y probar `views/ResetPassword/ResetPassword.tsx` para `/auth/reset-password?token=...`, formulario con `PasswordFields`, éxito con redirección resuelta, `INVALID_TOKEN`, `EXPIRED_TOKEN` y ausencia de token.
  **RF:** RF-19, RF-20, RF-50, RF-51, RF-52, RF-53, RF-54, RF-55, RF-56, RF-57, RF-58
  **Done when:** valida mínimo 8 y confirmación, envía token y contraseña, redirige según retorno resuelto y ofrece nueva recuperación ante enlaces inválidos/vencidos o sin token.

## Integración SPA y sesión

- [x] **T20.** Actualizar `AccountSession` para que Entrar navegue a `/auth` conservando `previous_url`, manteniendo Google solo como aviso de error y preservando sesión, logout y avisos existentes.
  **RF:** RF-1, RF-2, RF-6, RF-7, RF-34, RF-59, RF-65
  **Done when:** los tests de `AccountSession`, `Layout` y `Storefront` verifican Entrar hacia `/auth`, `previous_url` completa, sesión y logout sin regresiones.

- [x] **T21.** Registrar `/auth`, `/auth/verify-email` y `/auth/reset-password` en `src/app/routes.tsx` y cubrir su integración dentro de `Layout`.
  **RF:** RF-3, RF-41, RF-50, RF-59, RF-60
  **Done when:** las tres rutas son públicas dentro de `Layout` y los tests de integración verifican renderizado, navegación y chrome persistente.

- [x] **T22.** Cubrir con test de integración el retorno desde autenticación, verificación y restablecimiento a una URL completa de tienda de vendedor con aplicación de tema.
  **RF:** RF-6, RF-7, RF-45, RF-54, RF-59, RF-60, RF-61
  **Done when:** el test parte de una URL `/shop/...?...#...`, completa el flujo simulado y verifica navegación exacta y tema de `ShopScope`.

## Accesibilidad, verificación y cierre

- [ ] **T23.** Revisar y ajustar accesibilidad y responsive de las tres vistas: etiquetas, foco visible, teclado, anuncios de error/estado, áreas de 44 px y anchos desde 320 px.
  **RF:** RF-3, RF-18, RF-19, RF-43, RF-51
  **Done when:** la revisión manual y los tests de accesibilidad básicos confirman formularios etiquetados, foco visible, mensajes anunciados y sin desbordes a 320 px.

- [x] **T24.** Ejecutar `npm test` y `npm run verify` y corregir fallos de lint, tipos, cobertura o build.
  **RF:** RF-1 a RF-65
  **Done when:** `npm test` y `npm run verify` pasan con cobertura de líneas igual o superior al 90 % y sin advertencias de lint.

- [ ] **T25.** Realizar demostración manual completa en móvil y escritorio: registro con validaciones de contraseña/confirmación/teléfono, reenvío, bloqueo no verificado, login manual sin `return_to`, Google, recuperación `202`/`404`, verificación, restablecimiento, retornos a tienda y cancelación.
  **RF:** RF-1 a RF-65
  **Done when:** se documenta en la revisión que cada flujo y mensaje coincide con la spec, incluida la vuelta a tienda con tema y la conservación de sesión/logout.
