# UML 009 — Autenticación de cuenta en el storefront

Diagramas alineados con `specs/009-storefront-account-authentication/plan.md` y `tasks.md` para `client-web`. La SPA usa `VITE_API_BASE_URL` para todas las llamadas a `account-api`; las cookies de sesión viven en el navegador y se envían con `credentials: 'include'`. La UI no persiste contraseñas ni tokens en almacenamiento propio.

## Estructura de componentes y dependencias

```mermaid
flowchart TB
  Router["src/app/routes.tsx<br/>/auth · /auth/verify-email · /auth/reset-password"] --> Layout["views/Layout/Layout.tsx<br/>chrome + theme + Outlet"]
  Layout --> AccountSession["shared/components/AccountSession<br/>Entrar · sesión · logout · avisos"]
  Layout --> Auth["views/Auth/Auth.tsx<br/>login · registro · recuperación · Google"]
  Layout --> VerifyEmail["views/VerifyEmail/VerifyEmail.tsx"]
  Layout --> ResetPassword["views/ResetPassword/ResetPassword.tsx"]
  Layout --> ShopScope["views/ShopScope/ShopScope.tsx<br/>retorno a tienda + tema"]

  AccountSession --> ReturnUrl["shared/lib/auth-return-url"]
  AccountSession --> ExistingApi["shared/api/account<br/>get-session · post-logout · build-google-login-url"]

  Auth --> ReturnUrl
  Auth --> Validation["shared/lib/auth-validation"]
  Auth --> Errors["shared/lib/auth-error-messages"]
  Auth --> PasswordFields["shared/components/PasswordFields"]
  Auth --> Resend["shared/components/ResendVerification"]
  Auth --> AuthApi["shared/api/account<br/>post-login · post-register · post-forgot-password"]
  Auth --> GoogleUrl["build-google-login-url"]

  VerifyEmail --> ReturnUrl
  VerifyEmail --> Errors
  VerifyEmail --> Resend
  VerifyEmail --> VerifyApi["shared/api/account/post-verify-email"]

  ResetPassword --> ReturnUrl
  ResetPassword --> Errors
  ResetPassword --> PasswordFields
  ResetPassword --> ResetApi["shared/api/account/post-reset-password"]
  ResetPassword --> RecoverApi["shared/api/account/post-forgot-password"]

  PasswordFields --> Validation
  Resend --> Errors
  Resend --> ResendApi["shared/api/account/post-resend-verification"]

  ExistingApi --> AccountApi["account-api<br/>VITE_API_BASE_URL"]
  AuthApi --> AccountApi
  VerifyApi --> AccountApi
  ResetApi --> AccountApi
  ResendApi --> AccountApi
  AccountApi --> SessionCookie["Cookie de sesión<br/>credentials: include"]
  Auth -. "window.location.assign" .-> ReturnTarget["previous_url / return_to completo<br/>ruta + query + fragmento"]
  VerifyEmail -. "window.location.assign" .-> ReturnTarget
  ResetPassword -. "window.location.assign" .-> ReturnTarget
  ReturnTarget -. "recarga y GET /accounts/session" .-> AccountSession
  ReturnTarget -. "si es /shop/:shopSlug" .-> ShopScope
```

## Flujo principal de entrada, login y registro

```mermaid
sequenceDiagram
  actor U as Visitante
  participant AS as AccountSession
  participant R as Auth (/auth)
  participant V as auth-validation
  participant API as account-api
  participant URL as auth-return-url

  U->>AS: clic Entrar
  AS->>URL: captura window.location.href completa
  URL-->>AS: previous_url (pathname + search + hash)
  AS->>R: navega con previous_url
  R->>R: muestra Iniciar sesión / Crear cuenta / Recuperar / Google

  alt Login manual
    U->>R: email + contraseña
    R->>API: POST /accounts/login<br/>{ email, password } sin return_to<br/>credentials include
    alt 200 sesión abierta
      API-->>R: éxito + cookie de sesión
      R->>U: window.location.assign(previous_url)
    else INVALID_CREDENTIALS
      API-->>R: error de credenciales
      R-->>U: mensaje sin revelar el dato fallido
    else EMAIL_NOT_VERIFIED
      API-->>R: correo no verificado
      R-->>U: bloqueo + ResendVerification(email)
      U->>API: POST /accounts/verify-email/resend<br/>{ email, return_to }
      API-->>U: confirmación de instrucciones o error general/503
    end
  else Registro
    U->>R: nombre, apellido, email, contraseña, confirmación, teléfono opcional
    R->>V: valida mínimo 8, coincidencia y teléfono máximo 30
    alt validación UI falla
      V-->>R: mensaje en español, sin llamada
      R-->>U: error accesible y datos conservados
    else válido
      R->>API: POST /accounts/register<br/>{ name, surname, email, password, phone?, return_to }<br/>credentials include
      alt éxito
        API-->>R: cuenta creada no verificada
        R-->>U: aviso + ResendVerification sin sesión
      else EMAIL_ALREADY_EXISTS
        API-->>R: correo ya registrado
        R-->>U: aviso + accesos Iniciar sesión / Recuperar
      else 503 / error general
        API-->>R: error
        R-->>U: mensaje general + reintentar con datos
      end
    end
  end

  Note over R,U: Cancelar navega a previous_url (o / si no existe)
  Note over R,API: Google usa GET /accounts/login/google?return_to={previous_url}
```

## Recuperación, verificación y restablecimiento

```mermaid
sequenceDiagram
  actor U as Visitante
  participant A as Auth / ForgotPasswordForm
  participant V as VerifyEmail (/auth/verify-email)
  participant P as ResetPassword (/auth/reset-password)
  participant API as account-api
  participant URL as auth-return-url

  U->>A: solicita recuperación con email
  A->>API: POST /accounts/password/forgot<br/>{ email, return_to } credentials include
  alt 202 aceptado
    API-->>A: solicitud aceptada
    A-->>U: confirmación de instrucciones enviadas
  else 404 correo inexistente
    API-->>A: no existe cuenta
    A-->>U: «No existe una cuenta con ese correo» conservando email
  else 503 / error general
    API-->>A: error
    A-->>U: mensaje general + reintentar
  end

  U->>V: abre /auth/verify-email?token=...
  alt sin token
    V-->>U: enlace inválido sin llamar a API + ResendVerification
  else con token
    V-->>U: estado de carga
    V->>API: POST /accounts/verify-email<br/>{ token } credentials include
    alt éxito
      API-->>V: sesión por cookie + return_to opcional
      V->>URL: resuelve return_to || previous_url || /
      URL-->>V: destino completo
      V->>U: window.location.assign(destino)
    else INVALID_TOKEN / EXPIRED_TOKEN
      API-->>V: token inválido o vencido
      V-->>U: mensaje + ResendVerification conservando retorno
    else error general
      API-->>V: error
      V-->>U: mensaje general + reintentar
    end
  end

  U->>P: abre /auth/reset-password?token=...
  U->>P: contraseña nueva + confirmación
  P->>P: valida mínimo 8 y coincidencia
  P->>API: POST /accounts/password/reset<br/>{ token, password } credentials include
  alt éxito
    API-->>P: sesión por cookie + return_to opcional
    P->>URL: resuelve return_to || previous_url || /
    URL-->>P: destino completo
    P->>U: window.location.assign(destino)
  else INVALID_TOKEN / EXPIRED_TOKEN
    API-->>P: token inválido o vencido
    P-->>U: mensaje + nueva recuperación conservando retorno
  else sin token
    P-->>U: enlace inválido sin llamar a API + nueva recuperación
  end

  Note over URL,U: Al recargar, GET /accounts/session refleja la sesión;<br/>si el destino es /shop/:shopSlug, ShopScope aplica el tema de la tienda
```

## Contrato HTTP resumido

| Operación | Método | Path | Cuerpo / parámetros | Respuestas clave |
| --- | --- | --- | --- | --- |
| Iniciar sesión | POST | `/accounts/login` | `{ email, password }` sin `return_to` | 200 sesión; `INVALID_CREDENTIALS`; `EMAIL_NOT_VERIFIED` |
| Registro | POST | `/accounts/register` | `{ name, surname, email, password, phone?, return_to }` | éxito sin sesión; `EMAIL_ALREADY_EXISTS` |
| Reenviar verificación | POST | `/accounts/verify-email/resend` | `{ email, return_to }` | éxito; `503`/error general |
| Recuperar contraseña | POST | `/accounts/password/forgot` | `{ email, return_to }` | `202`; `404`; `503`/error general |
| Verificar correo | POST | `/accounts/verify-email` | `{ token }` | éxito con cookie + `return_to` opcional; `INVALID_TOKEN`; `EXPIRED_TOKEN` |
| Restablecer contraseña | POST | `/accounts/password/reset` | `{ token, password }` | éxito con cookie + `return_to` opcional; `INVALID_TOKEN`; `EXPIRED_TOKEN` |
| Entrar con Google | GET | `/accounts/login/google?return_to=...` | `return_to` codificado | navegación completa a `account-api` |
| Consultar sesión | GET | `/accounts/session` | — | `{ authenticated: false }` o `{ authenticated: true, id, email, name }` |
| Salir | POST | `/accounts/logout` | — | éxito o error; se conserva comportamiento de spec 001 |

## Reglas de retorno y sesión

- `previous_url` conserva ruta, query y fragmento, por ejemplo `/shop/bazar-b7k2m9?page=2#ofertas`.
- `return_to` solo viaja en el cuerpo de registro, reenvío de verificación y recuperación; el login manual nunca lo envía.
- Google lo envía en la URL del login Google; verificación y restablecimiento usan el `return_to` devuelto por `account-api` o `previous_url`.
- Toda vuelta usa navegación completa, de modo que `useAccountSession` repite `GET /accounts/session` y `ShopScope` aplica el tema si el destino es una ruta de tienda.
- No se guardan contraseñas, tokens ni sesiones propias en `localStorage`, `sessionStorage` o cookies del storefront.
