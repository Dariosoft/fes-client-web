export const ACCOUNT_PATHS = {
  session: '/accounts/session',
  logout: '/accounts/logout',
  login: '/accounts/login',
  register: '/accounts/register',
  googleLogin: '/accounts/login/google',
  forgotPassword: '/accounts/password/forgot',
  resetPassword: '/accounts/password/reset',
  verifyEmail: '/accounts/verify-email',
  resendVerification: '/accounts/verify-email/resend',
  publicShop: '/accounts/shops',
  publicShopByAccount: '/accounts/shops/by-account',
} as const;

export const ACCOUNT_PARAMS = {
  loginError: 'login_error',
  returnTo: 'return_to',
  token: 'token',
} as const;

export const ACCOUNT_CSRF = {
  cookieName: 'XSRF-TOKEN',
  headerName: 'X-XSRF-TOKEN',
} as const;

export const ACCOUNT_ERROR_CODES = {
  invalidCredentials: 'INVALID_CREDENTIALS',
  emailNotVerified: 'EMAIL_NOT_VERIFIED',
  emailAlreadyExists: 'EMAIL_ALREADY_EXISTS',
  invalidToken: 'INVALID_TOKEN',
  expiredToken: 'EXPIRED_TOKEN',
  validationError: 'VALIDATION_ERROR',
} as const;

export type AccountErrorCode =
  (typeof ACCOUNT_ERROR_CODES)[keyof typeof ACCOUNT_ERROR_CODES];
