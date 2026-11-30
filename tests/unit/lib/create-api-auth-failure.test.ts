import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { createApi, type AuthFailureEvent, type FetchFn } from '@/lib/create-api';

// When the backend says "this session is no longer valid" (a 401 on a request that carried a session
// token), the client tells the auth layer. The decision of what to do belongs there, not here.

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function setup(fetchImpl: FetchFn) {
  const onAuthFailure = vi.fn<(event: AuthFailureEvent) => void>();
  const api = createApi({ baseUrl: 'https://api.test', fetchImpl, onAuthFailure });
  return { api, onAuthFailure };
}

async function failureOf(request: Promise<unknown>): Promise<ApiError> {
  try {
    await request;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('Expected the request to fail, but it succeeded');
}

const UNAUTHORIZED = { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid session' } };

describe('a 401 on a request that carried a session token', () => {
  it('is reported once, with the path', async () => {
    const { api, onAuthFailure } = setup(vi.fn<FetchFn>().mockResolvedValue(json(401, UNAUTHORIZED)));

    await failureOf(api.get('/api/v1/bookings', 'old-token'));

    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(onAuthFailure).toHaveBeenCalledWith({ path: '/api/v1/bookings', token: 'old-token' });
  });

  it('still throws the ApiError, marked as a sign-in problem', async () => {
    const { api } = setup(vi.fn<FetchFn>().mockResolvedValue(json(401, UNAUTHORIZED)));

    const error = await failureOf(api.get('/api/v1/bookings', 'old-token'));

    expect(error.status).toBe(401);
    expect(error.isAuth).toBe(true);
  });

  it('is reported before the error reaches the caller', async () => {
    const order: string[] = [];
    const api = createApi({
      baseUrl: 'https://api.test',
      fetchImpl: vi.fn<FetchFn>().mockResolvedValue(json(401, UNAUTHORIZED)),
      onAuthFailure: () => {
        order.push('hook');
      },
    });

    await failureOf(api.get('/api/v1/bookings', 'old-token'));
    order.push('caller');

    expect(order).toEqual(['hook', 'caller']);
  });

  it('never changes the error the caller gets, even if the hook itself fails', async () => {
    const api = createApi({
      baseUrl: 'https://api.test',
      fetchImpl: vi.fn<FetchFn>().mockResolvedValue(json(401, UNAUTHORIZED)),
      onAuthFailure: () => {
        throw new Error('hook failed');
      },
    });

    const error = await failureOf(api.get('/api/v1/bookings', 'old-token'));

    expect(error.status).toBe(401);
    expect(error.isAuth).toBe(true);
  });
});

describe('everything else', () => {
  it('does not report a 401 on a request without a token, such as the login call', async () => {
    const { api, onAuthFailure } = setup(vi.fn<FetchFn>().mockResolvedValue(json(401, UNAUTHORIZED)));

    await failureOf(api.post('/api/v1/auth/login', { idToken: 'x' }));

    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  it.each([403, 404, 409, 500, 503])('does not report a %i, even with a token', async (status) => {
    const { api, onAuthFailure } = setup(vi.fn<FetchFn>().mockResolvedValue(json(status, {})));

    await failureOf(api.get('/api/v1/bookings', 'token'));

    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  it('does not report a good answer', async () => {
    const { api, onAuthFailure } = setup(vi.fn<FetchFn>().mockResolvedValue(json(200, { success: true })));

    await api.get('/api/v1/bookings', 'token');

    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  it('does not report a lost connection', async () => {
    const { api, onAuthFailure } = setup(vi.fn<FetchFn>().mockRejectedValue(new TypeError('Failed to fetch')));

    await failureOf(api.get('/api/v1/bookings', 'token'));

    expect(onAuthFailure).not.toHaveBeenCalled();
  });
});
