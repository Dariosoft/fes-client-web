import { buildAccountReturnTo } from '../account-return-to';
import { ACCOUNT_PATHS } from '../constants';
import {
  postAccountJson,
  readAccountSuccessBody,
  throwAccountError,
} from '../account-http';
import type { ResendVerificationRequest } from '../types';

export type PostResendVerificationInput = {
  email: string;
  returnTo: string;
};

export async function postResendVerification(
  input: PostResendVerificationInput,
): Promise<void> {
  const request: ResendVerificationRequest = {
    email: input.email,
    return_to: buildAccountReturnTo(input.returnTo),
  };
  const response = await postAccountJson(ACCOUNT_PATHS.resendVerification, request);

  if (!response.ok) {
    await throwAccountError(response);
  }

  await readAccountSuccessBody(response);
}
