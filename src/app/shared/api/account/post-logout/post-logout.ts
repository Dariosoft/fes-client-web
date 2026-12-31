import { getApiBaseUrl } from '../../../config/api-base-url';
import {
  CSRF_HEADER_NAME,
  getCsrfToken,
} from '../../../lib/csrf-token/csrf-token';
import { ACCOUNT_PATHS } from '../constants';

export async function postLogout(): Promise<void> {
  const csrfToken = await getCsrfToken();
  const response = await fetch(`${getApiBaseUrl()}${ACCOUNT_PATHS.logout}`, {
    method: 'POST',
    headers: { [CSRF_HEADER_NAME]: csrfToken },
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Logout request failed with status ${String(response.status)}`);
  }
}
