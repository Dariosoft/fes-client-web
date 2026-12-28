import { ACCOUNT_PATHS } from '../constants';
import {
  postAccountJson,
  readAccountSuccessBody,
  readOptionalReturnTo,
  throwAccountError,
} from '../account-http';
import type { AuthReturnResponse, ResetPasswordRequest } from '../types';

export type PostResetPasswordInput = {
  token: string;
  password: string;
};

export async function postResetPassword(
  input: PostResetPasswordInput,
): Promise<AuthReturnResponse> {
  const request: ResetPasswordRequest = {
    token: input.token,
    password: input.password,
  };
  const response = await postAccountJson(ACCOUNT_PATHS.resetPassword, request);

  if (!response.ok) {
    await throwAccountError(response);
  }

  const payload = await readAccountSuccessBody(response);

  return { returnTo: readOptionalReturnTo(payload) };
}
