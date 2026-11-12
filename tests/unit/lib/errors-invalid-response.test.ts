import { describe, expect, it } from 'vitest';
import { ERROR_CODES, describeInvalidResponse } from '@/lib/errors';

// A good (2xx) answer that is not the JSON we expect, for example a page injected by a proxy.

describe('describeInvalidResponse', () => {
  it('has its own error code, different from the unknown-error code', () => {
    expect(ERROR_CODES.INVALID_RESPONSE).toBe('INVALID_RESPONSE');
    expect(ERROR_CODES.INVALID_RESPONSE).not.toBe(ERROR_CODES.UNKNOWN);
  });

  it('describes it as a plain failure with a message safe to show', () => {
    expect(describeInvalidResponse(200)).toEqual({
      code: 'INVALID_RESPONSE',
      message: 'Something went wrong. Please try again.',
      status: 200,
      isNetwork: false,
      isAuth: false,
    });
  });

  it('keeps the status it was given', () => {
    expect(describeInvalidResponse(201).status).toBe(201);
  });
});
