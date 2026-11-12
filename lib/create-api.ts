import { ApiError } from './api-error';
import { describeInvalidResponse, describeResponseFailure, describeTransportFailure } from './errors';

/** The browser's `fetch`, or a fake one in tests. */
export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export const DEFAULT_TIMEOUT_MS = 15_000;

/** What the client tells the auth layer when the backend says the session is no longer valid. */
export interface AuthFailureEvent {
  readonly path: string;
  /** The session token the failed request carried, so a late answer for an old session can be told apart. */
  readonly token: string;
}

export interface CreateApiOptions {
  /** The backend address with no trailing slash, for example https://api.mlock.in */
  baseUrl: string;
  fetchImpl: FetchFn;
  /** How long to wait for a complete answer before giving up. */
  timeoutMs?: number;
  /**
   * Called when the backend answers 401 to a request that carried a session token: the session is no longer
   * valid, for example because the person signed in on another device. Not called for requests without a
   * token, such as the login call. A failure inside it never changes the error thrown to the caller.
   */
  onAuthFailure?: (event: AuthFailureEvent) => void;
}

/** Extra settings for one request. */
export interface RequestOptions {
  /**
   * Extra headers, for example Idempotency-Key. Authorization and Content-Type are set by the client
   * itself and always win over anything passed here.
   */
  readonly headers?: Readonly<Record<string, string>>;
}

export interface Api {
  get<T>(path: string, token?: string): Promise<T>;
  post<T>(path: string, body: unknown, token?: string, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, body: unknown, token?: string, options?: RequestOptions): Promise<T>;
  delete<T>(path: string, token?: string): Promise<T>;
}

type ParsedJson = { readable: true; value: unknown } | { readable: false };

function parseJson(text: string): ParsedJson {
  try {
    return { readable: true, value: JSON.parse(text) };
  } catch {
    return { readable: false };
  }
}

function transportError(timedOut: boolean): ApiError {
  const info = describeTransportFailure(timedOut ? 'timeout' : 'network');
  return new ApiError(0, info.message, undefined, { code: info.code, isNetwork: true, isAuth: false });
}

/** Builds the client that every page uses to talk to the MLock backend. */
export function createApi({ baseUrl, fetchImpl, timeoutMs = DEFAULT_TIMEOUT_MS, onAuthFailure }: CreateApiOptions): Api {
  function notifyAuthFailure(path: string, token: string): void {
    try {
      onAuthFailure?.({ path, token });
    } catch {
      // The hook is best effort and must never change the error the caller receives.
    }
  }

  async function request<T>(
    method: string,
    path: string,
    token: string | undefined,
    body?: unknown,
    extraHeaders?: Readonly<Record<string, string>>,
  ): Promise<T> {
    if (!path.startsWith('/')) {
      throw new Error(`API path must start with "/": ${path}`);
    }

    const headers: Record<string, string> = { ...extraHeaders };
    if (token !== undefined) headers['Authorization'] = `Bearer ${token}`;
    const init: RequestInit = { method, headers };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }

    const controller = new AbortController();
    init.signal = controller.signal;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      let response: Response;
      let text: string;
      try {
        response = await fetchImpl(`${baseUrl}${path}`, init);
        text = response.status === 204 ? '' : await response.text();
      } catch {
        throw transportError(timedOut);
      }

      if (response.status === 204) return undefined as T;

      const parsed = parseJson(text);

      if (!response.ok) {
        const data = parsed.readable ? parsed.value : null;
        const info = describeResponseFailure(response.status, data);
        if (response.status === 401 && token !== undefined) notifyAuthFailure(path, token);
        throw new ApiError(response.status, info.message, data, { code: info.code, isNetwork: false, isAuth: info.isAuth });
      }

      if (!parsed.readable) {
        const info = describeInvalidResponse(response.status);
        throw new ApiError(response.status, info.message, null, { code: info.code, isNetwork: false, isAuth: false });
      }

      return parsed.value as T;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    get: (path, token) => request('GET', path, token),
    post: (path, body, token, options) => request('POST', path, token, body, options?.headers),
    patch: (path, body, token, options) => request('PATCH', path, token, body, options?.headers),
    delete: (path, token) => request('DELETE', path, token),
  };
}
