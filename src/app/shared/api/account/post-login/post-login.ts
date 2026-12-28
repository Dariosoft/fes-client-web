import { ACCOUNT_PATHS } from '../constants';
import {
  postAccountJson,
  readAccountSuccessBody,
  throwAccountError,
} from '../account-http';
import type { LoginRequest } from '../types';

export async function postLogin(credentials: LoginRequest): Promise<void> {
  const response = await postAccountJson(ACCOUNT_PATHS.login, {
    email: credentials.email,
    password: credentials.password,
  });

  if (!response.ok) {
    await throwAccountError(response);
  }

  await readAccountSuccessBody(response);
}
