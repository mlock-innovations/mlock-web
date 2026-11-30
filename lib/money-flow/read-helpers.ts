import { ApiError } from '@/lib/api-error';
import { ERROR_CODES } from '@/lib/errors';

/** True for a plain object, not null and not a list. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** True for an amount of money in paise: a whole number, zero or more. Never text, never a fraction. */
export function isPaise(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/**
 * The error for a good answer we cannot read. It is a 502 on purpose: after an answer like that the thing
 * may well have happened on the server, so callers treat it as "outcome unknown", never as a clear no.
 */
export function invalidResponse(): ApiError {
  return new ApiError(502, 'The server sent an answer we could not read. Please try again.', null, {
    code: ERROR_CODES.INVALID_RESPONSE,
  });
}

/** Text that is only for showing: the text itself, or empty text when it is missing. */
export function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Text or nothing: for fields the server may leave empty. */
export function readNullableText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

/** Text we depend on (an id, a date to sort by). Missing or empty refuses the whole answer. */
export function readRequiredText(value: unknown): string {
  if (typeof value !== 'string' || value === '') throw invalidResponse();
  return value;
}

/** An amount of money we depend on. Anything but a whole number of paise refuses the whole answer. */
export function readRequiredPaise(value: unknown): number {
  if (!isPaise(value)) throw invalidResponse();
  return value;
}

/** A whole number at least `min` (a page number, a count). Anything else refuses the whole answer. */
export function readWholeNumber(value: unknown, min: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) throw invalidResponse();
  return value;
}
