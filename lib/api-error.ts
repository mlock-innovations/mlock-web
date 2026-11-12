import { ERROR_CODES } from './errors';

export interface ApiErrorDetails {
  code?: string;
  isNetwork?: boolean;
  isAuth?: boolean;
}

/**
 * Thrown by every failed request. The first three fields (status, message, data) are what the pages
 * have always read; code, isNetwork and isAuth are additions with calm defaults.
 * A status of 0 means the request never got an answer (no connection, or a timeout).
 */
export class ApiError extends Error {
  readonly code: string;
  readonly isNetwork: boolean;
  readonly isAuth: boolean;

  constructor(
    public readonly status: number,
    message: string,
    public readonly data?: unknown,
    details: ApiErrorDetails = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = details.code ?? ERROR_CODES.UNKNOWN;
    this.isNetwork = details.isNetwork ?? false;
    this.isAuth = details.isAuth ?? false;
  }
}
