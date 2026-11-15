import { ApiError } from '../api-error';

/** True when the server answered "there is no such thing" (404), as opposed to a failure that may pass on retry. */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
