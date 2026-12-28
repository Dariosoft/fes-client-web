import { getApiBaseUrl } from '../../../config/api-base-url';
import { buildAccountReturnTo } from '../account-return-to';
import { ACCOUNT_PARAMS, ACCOUNT_PATHS } from '../constants';

export function buildGoogleLoginUrl(returnToUrl: string): string {
  const returnTo = encodeURIComponent(buildAccountReturnTo(returnToUrl));
  return `${getApiBaseUrl()}${ACCOUNT_PATHS.googleLogin}?${ACCOUNT_PARAMS.returnTo}=${returnTo}`;
}
