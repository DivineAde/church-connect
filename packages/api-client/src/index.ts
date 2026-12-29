import type { ApiFailure, ApiSuccess, FieldError } from '@churchconnect/types';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly errors: FieldError[] = [],
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ClientOptions {
  baseUrl: string;
  fetch?: typeof fetch;
  /** Returns the CSRF token to send with state-changing requests. */
  getCsrfToken?: () => string | undefined | Promise<string | undefined>;
  /** Renews the session. Resolve true if the original request should be retried. */
  refreshSession?: () => Promise<boolean>;
  /** Called when the session cannot be renewed. */
  onAuthFailure?: () => void;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /** Set for calls such as login, where a 401 means bad credentials. */
  skipRefresh?: boolean;
}

export function createApiClient(options: ClientOptions) {
  const doFetch = options.fetch ?? ((input, init) => fetch(input, init));
  let refreshing: Promise<boolean> | null = null;

  // Concurrent 401s share one refresh, so rotation is never triggered twice.
  function refreshOnce(): Promise<boolean> {
    refreshing ??= options.refreshSession!()
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  async function send(path: string, request: RequestOptions): Promise<Response> {
    const method = request.method ?? 'GET';
    const headers: Record<string, string> = { Accept: 'application/json' };
    // A file upload is FormData: the browser sets its own multipart content type.
    const form = typeof FormData !== 'undefined' && request.body instanceof FormData;
    if (request.body !== undefined && !form) headers['Content-Type'] = 'application/json';
    const csrf = method === 'GET' ? undefined : await options.getCsrfToken?.();
    if (csrf) headers['X-CSRF-Token'] = csrf;

    return doFetch(`${options.baseUrl.replace(/\/$/, '')}${path}`, {
      method,
      headers,
      credentials: 'include',
      signal: request.signal,
      body:
        request.body === undefined
          ? undefined
          : form
            ? (request.body as FormData)
            : JSON.stringify(request.body),
    });
  }

  async function authorised(path: string, init: RequestOptions) {
    let response = await send(path, init);

    if (response.status === 401 && options.refreshSession && !init.skipRefresh) {
      if (await refreshOnce()) response = await send(path, init);
      if (response.status === 401) options.onAuthFailure?.();
    }
    return response;
  }

  /** For private files, which are fetched with the session rather than linked to. */
  async function blob(path: string, signal?: AbortSignal): Promise<Blob> {
    const response = await authorised(path, { signal });
    if (!response.ok) {
      throw new ApiError('The file could not be opened.', response.status, 'FILE_ERROR');
    }
    return response.blob();
  }

  async function request<T>(path: string, init: RequestOptions = {}): Promise<ApiSuccess<T>> {
    const response = await authorised(path, init);

    const payload = (await response.json().catch(() => null)) as ApiSuccess<T> | ApiFailure | null;

    if (!response.ok || !payload?.success) {
      const failure = payload && !payload.success ? payload : null;
      throw new ApiError(
        failure?.message ?? 'The server could not complete the request.',
        response.status,
        failure?.code ?? 'UNKNOWN_ERROR',
        failure?.errors,
        failure?.requestId,
      );
    }
    return payload;
  }

  return { request, blob };
}

export type ApiClient = ReturnType<typeof createApiClient>;
