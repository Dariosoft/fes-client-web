import { buildAccountReturnTo } from '../account-return-to';
import { ACCOUNT_PATHS } from '../constants';
import {
  postAccountJson,
  readAccountSuccessBody,
  throwAccountError,
} from '../account-http';
import type { RegisterRequest } from '../types';

export type PostRegisterInput = {
  name: string;
  surname: string;
  email: string;
  password: string;
  phone?: string;
  returnTo: string;
};

export async function postRegister(input: PostRegisterInput): Promise<void> {
  const phone = input.phone?.trim() ?? '';
  const request: RegisterRequest = {
    firstName: input.name,
    lastName: input.surname,
    email: input.email,
    password: input.password,
    return_to: buildAccountReturnTo(input.returnTo),
  };

  if (phone !== '') {
    request.phone = phone;
  }

  const response = await postAccountJson(ACCOUNT_PATHS.register, request);

  if (!response.ok) {
    await throwAccountError(response);
  }

  await readAccountSuccessBody(response);
}
