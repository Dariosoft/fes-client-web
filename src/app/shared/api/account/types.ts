export type AccountSessionResponse =
  | { authenticated: false }
  | { authenticated: true; id: string; email: string; name: string };

export type PublicShop = {
  sellerAccountId: string;
  slug: string;
  publicId: string;
  name: string;
  description: string | null;
  headerBackground: string;
  background: string;
  primary: string;
  highlight: string;
  card: string;
  logo: string | null;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  return_to: string;
};

export type ForgotPasswordRequest = {
  email: string;
  return_to: string;
};

export type ResendVerificationRequest = {
  email: string;
  return_to: string;
};

export type VerifyEmailRequest = {
  token: string;
};

export type ResetPasswordRequest = {
  token: string;
  password: string;
};

export type AuthReturnResponse = {
  returnTo: string | null;
};

export type Address = {
  id: string;
  label: string | null;
  street: string;
  number: string;
  locality: string;
  postalCode: string;
  province: string;
};

export type CreateAddressRequest = {
  label?: string;
  street: string;
  number: string;
  locality: string;
  postalCode: string;
  province: string;
};
