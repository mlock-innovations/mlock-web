import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import {
  describeBookingFailure,
  gotNoAnswer,
  isOutcomeUnknown,
  isRetryableBookingError,
} from '@/lib/money-flow/booking-errors';

const noAnswer = new ApiError(0, 'offline', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true });
const inProgress = new ApiError(409, 'Already being processed', null, { code: 'REQUEST_IN_PROGRESS' });
const serverDown = new ApiError(503, 'unavailable', null, { code: 'INTERNAL_ERROR' });
const rejected = new ApiError(400, 'Some details were not accepted.', null, { code: 'VALIDATION_ERROR' });
const keyReused = new ApiError(409, 'This booking attempt has already ended.', null, { code: 'IDEMPOTENCY_KEY_REUSED' });

describe('gotNoAnswer', () => {
  it('is true only for a request that never got an answer', () => {
    expect(gotNoAnswer(noAnswer)).toBe(true);
    expect(gotNoAnswer(serverDown)).toBe(false);
    expect(gotNoAnswer(new Error('x'))).toBe(false);
    expect(gotNoAnswer('x')).toBe(false);
  });
});

describe('isRetryableBookingError', () => {
  it('retries when there was no answer or the first request is still working', () => {
    expect(isRetryableBookingError(noAnswer)).toBe(true);
    expect(isRetryableBookingError(inProgress)).toBe(true);
  });

  it('does not retry a clear answer', () => {
    expect(isRetryableBookingError(rejected)).toBe(false);
    expect(isRetryableBookingError(keyReused)).toBe(false);
    expect(isRetryableBookingError(serverDown)).toBe(false);
  });
});

describe('isOutcomeUnknown', () => {
  it('is unknown when there was no answer, a request in progress, or a server error', () => {
    expect(isOutcomeUnknown(noAnswer)).toBe(true);
    expect(isOutcomeUnknown(inProgress)).toBe(true);
    expect(isOutcomeUnknown(serverDown)).toBe(true);
  });

  it('is known when the server clearly said no', () => {
    expect(isOutcomeUnknown(rejected)).toBe(false);
    expect(isOutcomeUnknown(keyReused)).toBe(false);
  });

  it('is known for a mistake that happened before anything was sent', () => {
    expect(isOutcomeUnknown(new Error('bug'))).toBe(false);
  });
});

describe('describeBookingFailure', () => {
  it('flags a dropped connection so the screen can show its own wording', () => {
    expect(describeBookingFailure(noAnswer)).toEqual({
      kind: 'connection-dropped',
      message: null,
      code: 'NETWORK_UNAVAILABLE',
      outcomeUnknown: true,
    });
  });

  it('passes on the server message otherwise', () => {
    expect(describeBookingFailure(rejected)).toEqual({
      kind: 'server',
      message: 'Some details were not accepted.',
      code: 'VALIDATION_ERROR',
      outcomeUnknown: false,
    });
  });

  it('has no message or code for something that is not an API error', () => {
    expect(describeBookingFailure(new Error('bug'))).toEqual({
      kind: 'server',
      message: null,
      code: null,
      outcomeUnknown: false,
    });
  });
});
