import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './index';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const ok = () => json(200, { success: true, message: 'ok', data: 1 });
const unauthorised = () =>
  json(401, { success: false, message: 'Sign in', code: 'UNAUTHORIZED', errors: [] });

describe('api client', () => {
  it('shares one refresh between concurrent 401 responses', async () => {
    let signedIn = false;
    const refreshSession = vi.fn(async () => (signedIn = true));
    const client = createApiClient({
      baseUrl: 'http://api',
      fetch: vi.fn(async () => (signedIn ? ok() : unauthorised())),
      refreshSession,
    });
    await Promise.all([client.request('/a'), client.request('/b')]);
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });

  it('retries once, then reports the failure without looping', async () => {
    const fetchMock = vi.fn(async () => unauthorised());
    const onAuthFailure = vi.fn();
    const client = createApiClient({
      baseUrl: 'http://api',
      fetch: fetchMock,
      refreshSession: async () => true,
      onAuthFailure,
    });
    await expect(client.request('/a')).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onAuthFailure).toHaveBeenCalledOnce();
  });

  it('copes with a non-JSON error body', async () => {
    const client = createApiClient({
      baseUrl: 'http://api',
      fetch: async () => new Response('<html>', { status: 502 }),
    });
    await expect(client.request('/a')).rejects.toMatchObject({ status: 502 });
  });
});
