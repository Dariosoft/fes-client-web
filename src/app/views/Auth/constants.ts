export const AUTH_MODES = {
  login: 'login',
  register: 'register',
  forgot: 'forgot',
} as const;

export type AuthMode = (typeof AUTH_MODES)[keyof typeof AUTH_MODES];

export const AUTH_COPY = {
  title: 'Tu cuenta',
  loginTab: 'Iniciar sesión',
  registerTab: 'Crear cuenta',
  googleDivider: 'o',
  cancel: 'Cancelar',
} as const;
