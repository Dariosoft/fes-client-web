import { getApiBaseUrl } from '../../../config/api-base-url';
import { ACCOUNT_CSRF, ACCOUNT_PATHS } from '../constants';
import { getCsrfToken } from '../csrf-token/csrf-token';

export async function postLogout(): Promise<void> {
  const csrfToken = await getCsrfToken();
  const response = await fetch(`${getApiBaseUrl()}${ACCOUNT_PATHS.logout}`, {
    method: 'POST',
    headers: { [ACCOUNT_CSRF.headerName]: csrfToken },
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Logout request failed with status ${String(response.status)}`);
  }
}
