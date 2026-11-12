import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { createSessionExchanger, type ExchangeApi, type ExchangeableUser } from '@/lib/auth/session-exchange';

// Turns a signed-in Firebase user into an MLock session. A temporary problem must never sign anyone out.

const LOGIN_PATH = '/api/v1/auth/login';

function makeUser(uid = 'firebase-1'): ExchangeableUser & { getIdToken: ReturnType<typeof vi.fn<() => Promise<string>>> } {
  return { uid, getIdToken: vi.fn<() => Promise<string>>().mockResolvedValue('id-token') };
}

function loginAnswer(sessionToken = 'session-1', userId = 'user-1'): unknown {
  return { success: true, data: { sessionToken, user: { userId } } };
}

function refused(status: number): ApiError {
  return new ApiError(status, 'refused', null, { code: 'SOME_CODE' });
}

function setup() {
  const post = vi.fn<ExchangeApi['post']>();
  const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
  const report = vi.fn<(outcome: 'rejected' | 'unavailable', error: unknown) => void>();
  const exchange = createSessionExchanger({ api: { post }, sleep, report });
  return { post, sleep, report, exchange };
}

describe('the request', () => {
  it('sends the Firebase id token to the login path, once', async () => {
    const { post, exchange } = setup();
    post.mockResolvedValue(loginAnswer());

    await exchange(makeUser());

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(LOGIN_PATH, { idToken: 'id-token' });
  });

  it('returns the session token and the user id', async () => {
    const { post, exchange } = setup();
    post.mockResolvedValue(loginAnswer('abc', 'user-9'));

    expect(await exchange(makeUser())).toEqual({ kind: 'ok', sessionToken: 'abc', userId: 'user-9' });
  });
});

describe('a clear refusal', () => {
  it.each([400, 401, 403, 404, 409, 422])('is reported as rejected at once, with no retry: %i', async (status) => {
    const { post, sleep, exchange } = setup();
    post.mockRejectedValue(refused(status));

    expect(await exchange(makeUser())).toEqual({ kind: 'rejected', status });
    expect(post).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
});

describe('a temporary problem', () => {
  const temporary: Array<[string, unknown]> = [
    ['no network', new ApiError(0, 'offline', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true })],
    ['a timeout', new ApiError(0, 'slow', undefined, { code: 'REQUEST_TIMEOUT', isNetwork: true })],
    ['a 500', refused(500)],
    ['a 502', refused(502)],
    ['a 503', refused(503)],
    ['a 408', refused(408)],
    ['a 429', refused(429)],
    ['an unreadable answer', new ApiError(200, 'bad', null, { code: 'INVALID_RESPONSE' })],
    ['an error that is not an ApiError', new Error('weird')],
  ];

  it.each(temporary)('is retried after 1s, 2s and 4s and then reported as unavailable, never as rejected: %s', async (_label, error) => {
    const { post, sleep, exchange } = setup();
    post.mockRejectedValue(error);

    expect(await exchange(makeUser())).toEqual({ kind: 'unavailable' });
    expect(post).toHaveBeenCalledTimes(4);
    expect(sleep.mock.calls.map((call) => call[0])).toEqual([1000, 2000, 4000]);
  });

  it('succeeds when a retry works', async () => {
    const { post, sleep, exchange } = setup();
    post.mockRejectedValueOnce(refused(503)).mockResolvedValueOnce(loginAnswer('later', 'user-2'));

    expect(await exchange(makeUser())).toEqual({ kind: 'ok', sessionToken: 'later', userId: 'user-2' });
    expect(post).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(1000);
  });

  it('includes Firebase failing to hand over its token', async () => {
    const { post, exchange } = setup();
    const user = makeUser();
    user.getIdToken.mockRejectedValue(new Error('firebase unavailable'));

    expect(await exchange(user)).toEqual({ kind: 'unavailable' });
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    ['no session token', { success: true, data: { user: { userId: 'u' } } }],
    ['an empty session token', { success: true, data: { sessionToken: '', user: { userId: 'u' } } }],
    ['no user id', { success: true, data: { sessionToken: 's' } }],
    ['nothing useful at all', null],
  ])('includes a good answer with %s', async (_label, answer) => {
    const { post, exchange } = setup();
    post.mockResolvedValue(answer);

    expect(await exchange(makeUser())).toEqual({ kind: 'unavailable' });
    expect(post).toHaveBeenCalledTimes(4);
  });
});

describe('overlapping calls', () => {
  it('share one request for the same user', async () => {
    const { post, exchange } = setup();
    let release: (value: unknown) => void = () => undefined;
    post.mockReturnValue(new Promise((resolve) => {
      release = resolve;
    }));
    const user = makeUser();

    const first = exchange(user);
    const second = exchange(user);
    release(loginAnswer('shared', 'user-1'));

    expect(await first).toEqual({ kind: 'ok', sessionToken: 'shared', userId: 'user-1' });
    expect(await second).toEqual({ kind: 'ok', sessionToken: 'shared', userId: 'user-1' });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('start a fresh request once the earlier one has finished', async () => {
    const { post, exchange } = setup();
    post.mockResolvedValue(loginAnswer());
    const user = makeUser();

    await exchange(user);
    await exchange(user);

    expect(post).toHaveBeenCalledTimes(2);
  });

  it('do not share between different users', async () => {
    const { post, exchange } = setup();
    post.mockResolvedValue(loginAnswer());

    await Promise.all([exchange(makeUser('a')), exchange(makeUser('b'))]);

    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('reporting', () => {
  it('reports a refusal once', async () => {
    const { post, report, exchange } = setup();
    const error = refused(403);
    post.mockRejectedValue(error);

    await exchange(makeUser());

    expect(report).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith('rejected', error);
  });

  it('reports giving up once, not once per retry', async () => {
    const { post, report, exchange } = setup();
    post.mockRejectedValue(refused(503));

    await exchange(makeUser());

    expect(report).toHaveBeenCalledTimes(1);
    expect(report.mock.calls[0]?.[0]).toBe('unavailable');
  });

  it('does not report a success', async () => {
    const { post, report, exchange } = setup();
    post.mockResolvedValue(loginAnswer());

    await exchange(makeUser());

    expect(report).not.toHaveBeenCalled();
  });

  it('is never allowed to change the result, even if reporting itself fails', async () => {
    const post = vi.fn<ExchangeApi['post']>().mockRejectedValue(refused(403));
    const exchange = createSessionExchanger({
      api: { post },
      sleep: () => Promise.resolve(),
      report: () => {
        throw new Error('reporting is down');
      },
    });

    expect(await exchange(makeUser())).toEqual({ kind: 'rejected', status: 403 });
  });
});
