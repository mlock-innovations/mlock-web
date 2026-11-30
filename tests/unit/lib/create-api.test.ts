import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { createApi, type FetchFn } from '@/lib/create-api';

// The client every page uses to talk to the backend, tested with a fake fetch.

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function makeApi(fetchImpl: FetchFn, timeoutMs?: number) {
  return createApi({ baseUrl: 'https://api.test', fetchImpl, ...(timeoutMs === undefined ? {} : { timeoutMs }) });
}

/** Waits for a request to fail and hands back the error, so a test can look at it. */
async function failureOf(request: Promise<unknown>): Promise<ApiError> {
  try {
    await request;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('Expected the request to fail, but it succeeded');
}

function sentHeaders(fetchImpl: ReturnType<typeof vi.fn<FetchFn>>): Record<string, string> {
  return (fetchImpl.mock.calls[0]?.[1].headers ?? {}) as Record<string, string>;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('sending a request', () => {
  it('sends a GET to the backend address plus the path, with no body and no content type', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(200, { success: true }));

    await makeApi(fetchImpl).get('/api/v1/stations');

    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe('https://api.test/api/v1/stations');
    expect(init?.method).toBe('GET');
    expect(init?.body).toBeUndefined();
    expect(sentHeaders(fetchImpl)['Content-Type']).toBeUndefined();
    expect(sentHeaders(fetchImpl)['Authorization']).toBeUndefined();
  });

  it('sends the session token as a Bearer header when one is given', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(200, {}));

    await makeApi(fetchImpl).get('/api/v1/me', 'abc123');

    expect(sentHeaders(fetchImpl)['Authorization']).toBe('Bearer abc123');
  });

  it('sends a POST with a JSON body and the matching content type', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(200, {}));

    await makeApi(fetchImpl).post('/api/v1/bookings', { lockerId: 'L1' }, 'tok');

    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"lockerId":"L1"}');
    expect(sentHeaders(fetchImpl)['Content-Type']).toBe('application/json');
    expect(sentHeaders(fetchImpl)['Authorization']).toBe('Bearer tok');
  });

  it('sends a PATCH with a JSON body', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(200, {}));

    await makeApi(fetchImpl).patch('/api/v1/profile', { name: 'Asha' });

    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe('{"name":"Asha"}');
    expect(sentHeaders(fetchImpl)['Content-Type']).toBe('application/json');
  });

  it('sends a DELETE with no body and no content type', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(200, {}));

    await makeApi(fetchImpl).delete('/api/v1/saved/1', 'tok');

    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init?.method).toBe('DELETE');
    expect(init?.body).toBeUndefined();
    expect(sentHeaders(fetchImpl)['Content-Type']).toBeUndefined();
  });

  it('refuses a path that does not start with a slash, without sending anything', async () => {
    const fetchImpl = vi.fn<FetchFn>();

    await expect(makeApi(fetchImpl).get('api/v1/stations')).rejects.toThrow(/must start with/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('a good answer', () => {
  it('returns the parsed JSON', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(200, { success: true, data: { id: 'x' } }));

    expect(await makeApi(fetchImpl).get('/api/v1/x')).toEqual({ success: true, data: { id: 'x' } });
  });

  it('returns nothing for a 204 answer', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(new Response(null, { status: 204 }));

    expect(await makeApi(fetchImpl).delete('/api/v1/x')).toBeUndefined();
  });

  it('reports a good answer that is not valid JSON as an unexpected answer', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(new Response('<html>hello</html>', { status: 200 }));

    const error = await failureOf(makeApi(fetchImpl).get('/api/v1/x'));

    expect(error.code).toBe('INVALID_RESPONSE');
    expect(error.status).toBe(200);
    expect(error.message).toBe('Something went wrong. Please try again.');
  });
});

describe('a failed answer', () => {
  it('throws an ApiError with the backend message, code and full answer', async () => {
    const body = { success: false, error: { code: 'LOCKER_UNAVAILABLE', message: 'That locker was just taken.' } };
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(409, body));

    const error = await failureOf(makeApi(fetchImpl).post('/api/v1/bookings', {}));

    expect(error.status).toBe(409);
    expect(error.message).toBe('That locker was just taken.');
    expect(error.code).toBe('LOCKER_UNAVAILABLE');
    expect(error.data).toEqual(body);
    expect(error.isNetwork).toBe(false);
    expect(error.isAuth).toBe(false);
  });

  it('shows the specific field message for a form problem', async () => {
    const body = { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid request body', details: { fieldErrors: { name: ['Name is too short'] } } } };
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(400, body));

    const error = await failureOf(makeApi(fetchImpl).patch('/api/v1/profile', {}));

    expect(error.message).toBe('Name is too short');
  });

  it('marks a 401 as a sign-in problem', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(401, { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid session' } }));

    const error = await failureOf(makeApi(fetchImpl).get('/api/v1/me', 'old'));

    expect(error.isAuth).toBe(true);
    expect(error.message).toBe('Your session has expired. Please sign in again.');
  });

  it('copes with a failure answer that is a web page, not JSON', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));

    const error = await failureOf(makeApi(fetchImpl).get('/api/v1/x'));

    expect(error.status).toBe(502);
    expect(error.message).toBe("Something went wrong on our end — this isn't your fault. Please try again in a moment.");
    expect(error.data).toBeNull();
  });
});

describe('no answer at all', () => {
  it('turns a lost connection into an ApiError with status 0', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await failureOf(makeApi(fetchImpl).get('/api/v1/x'));

    expect(error.status).toBe(0);
    expect(error.code).toBe('NETWORK_UNAVAILABLE');
    expect(error.isNetwork).toBe(true);
    expect(error.message).toBe("You're not connected to the internet. Check your connection and try again.");
  });

  it('does the same when fetch itself throws at once', async () => {
    const fetchImpl = vi.fn<FetchFn>().mockImplementation(() => {
      throw new Error('boom');
    });

    const error = await failureOf(makeApi(fetchImpl).get('/api/v1/x'));

    expect(error.code).toBe('NETWORK_UNAVAILABLE');
  });

  it('gives up after 15 seconds by default and says the server was too slow', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<FetchFn>().mockImplementation(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            reject(new DOMException('aborted', 'AbortError'));
          });
        }),
    );

    const pending = failureOf(makeApi(fetchImpl).get('/api/v1/x'));
    await vi.advanceTimersByTimeAsync(14999);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    const error = await pending;

    expect(error.status).toBe(0);
    expect(error.code).toBe('REQUEST_TIMEOUT');
    expect(error.isNetwork).toBe(true);
  });

  it('leaves no timer running after a good answer', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(200, {}));

    await makeApi(fetchImpl).get('/api/v1/x');

    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves no timer running after a failed answer', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<FetchFn>().mockResolvedValue(json(500, {}));

    await failureOf(makeApi(fetchImpl).get('/api/v1/x'));

    expect(vi.getTimerCount()).toBe(0);
  });
});
