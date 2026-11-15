import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { describeRequestFailure } from '@/lib/money-flow/request-failure';

describe('describeRequestFailure', () => {
  it('says a dropped connection leaves the outcome unknown', () => {
    const failure = describeRequestFailure(new ApiError(0, 'offline', undefined, { isNetwork: true }));
    expect(failure).toMatchObject({ kind: 'connection-dropped', outcomeUnknown: true });
  });

  it('passes on the words of a clear no from the server', () => {
    const failure = describeRequestFailure(new ApiError(400, 'Wallet is full', null, { code: 'VALIDATION_ERROR' }));
    expect(failure).toMatchObject({ kind: 'server', message: 'Wallet is full', outcomeUnknown: false });
  });

  it('says a server error leaves the outcome unknown', () => {
    expect(describeRequestFailure(new ApiError(503, 'down', null, { code: 'INTERNAL_ERROR' }))).toMatchObject({ outcomeUnknown: true });
  });
});
