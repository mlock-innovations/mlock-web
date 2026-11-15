import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';

// The error every failed request throws. Existing pages read .status and .message and use instanceof,
// so that shape must never change; the extra fields are additions.

describe('ApiError', () => {
  it('keeps the shape the existing pages rely on', () => {
    const error = new ApiError(402, 'Not enough balance', { success: false });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.name).toBe('ApiError');
    expect(error.status).toBe(402);
    expect(error.message).toBe('Not enough balance');
    expect(error.data).toEqual({ success: false });
  });

  it('has calm defaults for the extra fields', () => {
    const error = new ApiError(500, 'Oops');

    expect(error.data).toBeUndefined();
    expect(error.code).toBe('UNKNOWN_ERROR');
    expect(error.isNetwork).toBe(false);
    expect(error.isAuth).toBe(false);
  });

  it('carries the extra details when they are given', () => {
    const error = new ApiError(0, 'No connection', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true });

    expect(error.code).toBe('NETWORK_UNAVAILABLE');
    expect(error.isNetwork).toBe(true);
    expect(error.isAuth).toBe(false);
  });

  it('is still recognised after being thrown and caught', () => {
    let caught: unknown;
    try {
      throw new ApiError(404, 'Not found');
    } catch (error) {
      caught = error;
    }

    expect(caught instanceof ApiError).toBe(true);
    expect((caught as ApiError).status).toBe(404);
  });
});
