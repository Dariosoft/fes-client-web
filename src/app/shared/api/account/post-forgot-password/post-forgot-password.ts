import { buildAccountReturnTo } from '../account-return-to';
import { ACCOUNT_PATHS } from '../constants';
import {
  postAccountJson,
  readAccountSuccessBody,
  throwAccountError,
} from '../account-http';
import type { ForgotPasswordRequest } from '../types';

export type PostForgotPasswordInput = {
  email: string;
  returnTo: string;
};

export async function postForgotPassword(input: PostForgotPasswordInput): Promise<void> {
  const request: ForgotPasswordRequest = {
    email: input.email,
    return_to: buildAccountReturnTo(input.returnTo),
  };
  const response = await postAccountJson(ACCOUNT_PATHS.forgotPassword, request);

  if (!response.ok) {
    await throwAccountError(response);
  }

  await readAccountSuccessBody(response);
}
