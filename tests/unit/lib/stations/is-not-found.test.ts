import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { isNotFound } from '@/lib/stations/is-not-found';

describe('isNotFound', () => {
  it('is true for a 404 from the server', () => {
    expect(isNotFound(new ApiError(404, 'Not found'))).toBe(true);
  });
  it.each([[400], [401], [403], [500], [503]])('is false for a %s', (status) => {
    expect(isNotFound(new ApiError(status, 'x'))).toBe(false);
  });
  it('is false for a dropped connection', () => {
    expect(isNotFound(new ApiError(0, 'offline', undefined, { isNetwork: true }))).toBe(false);
  });
  it.each([[null], [undefined], ['404'], [{ status: 404 }], [new Error('404')]])('is false for %s', (value) => {
    expect(isNotFound(value)).toBe(false);
  });
});
