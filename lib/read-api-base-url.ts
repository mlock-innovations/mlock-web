const SETTING = 'NEXT_PUBLIC_API_URL';

function problem(detail: string): Error {
  return new Error(`${SETTING} ${detail} It must be the backend address only, for example https://api.mlock.in (no path, no query).`);
}

/**
 * Turns the raw backend address setting into a clean address, or stops with a clear message.
 * There is deliberately no default: a forgotten setting must never send traffic to some other server.
 */
export function readApiBaseUrl(raw: string | undefined): string {
  const value = raw?.trim() ?? '';
  if (value === '') throw problem('is not set.');

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw problem(`is not a valid address (got "${value}").`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw problem(`must start with http:// or https:// (got "${value}").`);
  }
  if (url.username !== '' || url.password !== '') {
    throw problem('must not contain a user name or password.');
  }
  if (url.pathname.replace(/\/+$/, '') !== '') {
    throw problem(`must not contain a path, because the app adds /api/v1 itself (got "${value}").`);
  }
  if (url.search !== '' || url.hash !== '') {
    throw problem(`must not contain a query or a fragment (got "${value}").`);
  }

  return url.origin;
}
