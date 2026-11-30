import { describe, expect, it } from 'vitest';
import { describeResponseFailure, describeTransportFailure } from '@/lib/errors';

// What a person is told when something fails. The backend always answers failures in one shape:
//   { success: false, error: { code, message, details } }

function failure(code: string, message?: string, details?: unknown) {
  return { success: false, error: { code, ...(message === undefined ? {} : { message }), ...(details === undefined ? {} : { details }) } };
}

describe('telling a person why a request failed', () => {
  it('uses the backend\'s own message and code', () => {
    const result = describeResponseFailure(409, failure('LOCKER_UNAVAILABLE', 'That locker was just taken.'));

    expect(result).toEqual({ code: 'LOCKER_UNAVAILABLE', message: 'That locker was just taken.', status: 409, isNetwork: false, isAuth: false });
  });

  it('shows the specific field message for a form problem', () => {
    const body = failure('VALIDATION_ERROR', 'Invalid request body', { fieldErrors: { phone: ['Enter a valid mobile number'] } });

    expect(describeResponseFailure(400, body).message).toBe('Enter a valid mobile number');
  });

  it('uses the first field message when several are given', () => {
    const body = failure('VALIDATION_ERROR', 'Invalid request body', { fieldErrors: { name: ['Name is too short', 'Name has bad letters'], email: ['Bad email'] } });

    expect(describeResponseFailure(400, body).message).toBe('Name is too short');
  });

  it('falls back to a general sentence for a validation problem with no field message', () => {
    expect(describeResponseFailure(400, failure('VALIDATION_ERROR', 'Invalid request body')).message).toBe(
      'Some details were not accepted. Please check and try again.',
    );
  });

  it('ignores empty or malformed field messages', () => {
    const empty = failure('SOME_CODE', 'The real message', { fieldErrors: { phone: [] } });
    const malformed = failure('SOME_CODE', 'The real message', { fieldErrors: { phone: 'not a list' } });

    expect(describeResponseFailure(400, empty).message).toBe('The real message');
    expect(describeResponseFailure(400, malformed).message).toBe('The real message');
  });

  it('replaces the internal error text with a friendly sentence', () => {
    expect(describeResponseFailure(500, failure('INTERNAL_ERROR', 'null value in column x')).message).toBe(
      'Something went wrong on our end. Please try again in a moment.',
    );
  });

  it('marks an expired session and says so', () => {
    const result = describeResponseFailure(401, failure('UNAUTHORIZED', 'Invalid session'));

    expect(result.message).toBe('Your session has expired. Please sign in again.');
    expect(result.isAuth).toBe(true);
  });

  it.each(['TOKEN_EXPIRED', 'INVALID_TOKEN'])('treats the code %s as a sign-in problem', (code) => {
    expect(describeResponseFailure(403, failure(code, 'x')).isAuth).toBe(true);
  });

  it('treats any 401 as a sign-in problem, even without a code', () => {
    const result = describeResponseFailure(401, null);

    expect(result.isAuth).toBe(true);
    expect(result.message).toBe('Your session has expired. Please sign in again.');
  });

  it('does not treat other failures as sign-in problems', () => {
    expect(describeResponseFailure(409, failure('LOCKER_UNAVAILABLE', 'x')).isAuth).toBe(false);
  });

  it.each(['', '   '])('uses the status sentence when the backend message is blank (%j)', (blank) => {
    expect(describeResponseFailure(404, failure('NOT_FOUND', blank)).message).toBe(
      "We couldn't find this. It may have been removed or already completed.",
    );
  });

  it.each([
    [403, "You don't have access to this. If you think that's wrong, contact support."],
    [404, "We couldn't find this. It may have been removed or already completed."],
    [408, 'The request timed out. Please try again.'],
    [429, "You've made too many attempts. Please wait a minute and try again."],
    [503, 'MLock is temporarily unavailable, usually for a short update. Please try again in a few minutes.'],
    [500, "Something went wrong on our end — this isn't your fault. Please try again in a moment."],
    [502, "Something went wrong on our end — this isn't your fault. Please try again in a moment."],
    [418, "That request couldn't be completed. Please check the details and try again."],
  ])('says the right thing for a bare %i', (status, message) => {
    const result = describeResponseFailure(status, null);

    expect(result.message).toBe(message);
    expect(result.code).toBe('UNKNOWN_ERROR');
    expect(result.status).toBe(status);
    expect(result.isNetwork).toBe(false);
  });

  it.each([['<html>Bad gateway</html>'], [42], [[1, 2]], [undefined]])('copes with an answer that is not our JSON (%j)', (body) => {
    const result = describeResponseFailure(502, body);

    expect(result.code).toBe('UNKNOWN_ERROR');
    expect(result.message).toBe("Something went wrong on our end — this isn't your fault. Please try again in a moment.");
  });
});

describe('telling a person the request never reached the server', () => {
  it('describes having no connection', () => {
    expect(describeTransportFailure('network')).toEqual({
      code: 'NETWORK_UNAVAILABLE',
      message: "You're not connected to the internet. Check your connection and try again.",
      status: null,
      isNetwork: true,
      isAuth: false,
    });
  });

  it('describes a slow server', () => {
    expect(describeTransportFailure('timeout')).toEqual({
      code: 'REQUEST_TIMEOUT',
      message: 'The server took too long to respond. Your connection may be slow — please try again.',
      status: null,
      isNetwork: true,
      isAuth: false,
    });
  });
});
