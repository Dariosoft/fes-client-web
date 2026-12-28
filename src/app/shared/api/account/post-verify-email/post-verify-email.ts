import { ACCOUNT_PATHS } from '../constants';
import {
  postAccountJson,
  readAccountSuccessBody,
  readOptionalReturnTo,
  throwAccountError,
} from '../account-http';
import type { AuthReturnResponse, VerifyEmailRequest } from '../types';

export type PostVerifyEmailInput = {
  token: string;
};

export async function postVerifyEmail(
  input: PostVerifyEmailInput,
): Promise<AuthReturnResponse> {
  const request: VerifyEmailRequest = { token: input.token };
  const response = await postAccountJson(ACCOUNT_PATHS.verifyEmail, request);

  if (!response.ok) {
    await throwAccountError(response);
  }

  const payload = await readAccountSuccessBody(response);

  return { returnTo: readOptionalReturnTo(payload) };
}
