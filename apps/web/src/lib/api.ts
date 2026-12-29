import { ApiError, createApiClient } from '@churchconnect/api-client';
import { env } from '@/config/env';

let csrf: Promise<string> | null = null;

function csrfToken() {
  csrf ??= api
    .request<{ token: string }>('/auth/csrf', { skipRefresh: true })
    .then((r) => r.data.token)
    .catch((error: unknown) => {
      csrf = null;
      throw error;
    });
  return csrf;
}

/** Drop the cached token, for example after the server rejects it. */
export function resetCsrf() {
  csrf = null;
}

export const api = createApiClient({
  baseUrl: env.apiUrl,
  getCsrfToken: csrfToken,
  refreshSession: async () => {
    try {
      await api.request('/auth/refresh', { method: 'POST', skipRefresh: true });
      return true;
    } catch (error) {
      // Another tab renewed it first: its new cookies are already in place.
      if (error instanceof ApiError && error.status === 409) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        return true;
      }
      resetCsrf();
      return false;
    }
  },
});
