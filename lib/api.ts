import { notifySessionRejected } from './auth/session-events';
import { createApi } from './create-api';
import { API_BASE_URL } from './env';

export { ApiError } from './api-error';

// `fetch` is wrapped in an arrow function on purpose. A bare `fetch` stored in a variable and called
// later can fail in browsers with "Illegal invocation".
export const api = createApi({
  baseUrl: API_BASE_URL,
  fetchImpl: (url, init) => fetch(url, init),
  // A 401 on a request that carried a session token means that session is over. The auth provider listens.
  onAuthFailure: ({ token }) => {
    notifySessionRejected({ token });
  },
});
