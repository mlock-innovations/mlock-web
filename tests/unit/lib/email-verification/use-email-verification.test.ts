import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { useEmailVerification } from '@/lib/email-verification/use-email-verification';

const failure = (status: number, message: string, code: string): ApiError =>
  new ApiError(status, message, undefined, { code });

const SENT = { success: true, data: { sent: true, retryAfterSeconds: 45 } };

function setup(post = vi.fn().mockResolvedValue(SENT)) {
  const onVerified = vi.fn();
  const hook = renderHook(() => useEmailVerification({ api: { post }, token: 'tok', onVerified }));
  return { ...hook, post, onVerified };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useEmailVerification: starting point', () => {
  it('starts on the first view with nothing typed and nothing running', () => {
    const { result } = setup();
    expect(result.current).toMatchObject({
      phase: 'intro',
      code: '',
      problem: null,
      note: null,
      secondsLeft: 0,
      sending: false,
      verifying: false,
    });
  });
});

describe('useEmailVerification: sending a code', () => {
  it('asks for a code, moves to the code boxes and starts the wait', async () => {
    const { result, post } = setup();
    await act(async () => {
      await result.current.sendCode();
    });
    expect(post).toHaveBeenCalledWith('/api/v1/users/me/email/send-code', {}, 'tok');
    expect(result.current.phase).toBe('code');
    expect(result.current.secondsLeft).toBe(45);
    expect(result.current.sending).toBe(false);
    expect(result.current.problem).toBeNull();
  });

  it('counts the wait down every second and stops at zero', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.sendCode();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.secondsLeft).toBe(44);
    act(() => {
      vi.advanceTimersByTime(44_000);
    });
    expect(result.current.secondsLeft).toBe(0);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.secondsLeft).toBe(0);
  });

  it('does nothing while the wait is running', async () => {
    const { result, post } = setup();
    await act(async () => {
      await result.current.sendCode();
    });
    await act(async () => {
      await result.current.sendCode();
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('allows another code once the wait is over', async () => {
    const { result, post } = setup();
    await act(async () => {
      await result.current.sendCode();
    });
    act(() => {
      vi.advanceTimersByTime(45_000);
    });
    await act(async () => {
      await result.current.sendCode();
    });
    expect(post).toHaveBeenCalledTimes(2);
    expect(result.current.secondsLeft).toBe(45);
  });

  it('sends only one request when asked twice at once', async () => {
    const { result, post } = setup();
    await act(async () => {
      await Promise.all([result.current.sendCode(), result.current.sendCode()]);
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('stays on the first view and shows the server sentence when sending fails', async () => {
    const post = vi.fn().mockRejectedValue(failure(502, 'We could not send the email. Please try again in a moment.', 'EMAIL_SEND_FAILED'));
    const { result } = setup(post);
    await act(async () => {
      await result.current.sendCode();
    });
    expect(result.current.phase).toBe('intro');
    expect(result.current.problem).toEqual({ kind: 'show', message: 'We could not send the email. Please try again in a moment.' });
    expect(result.current.secondsLeft).toBe(0);
    expect(result.current.sending).toBe(false);
  });

  it('uses no sentence of its own for a failure that is not an ApiError', async () => {
    const { result } = setup(vi.fn().mockRejectedValue(new Error('boom')));
    await act(async () => {
      await result.current.sendCode();
    });
    expect(result.current.problem).toEqual({ kind: 'show', message: null });
  });

  it('goes to the code boxes with a note when a code was just sent', async () => {
    const { result } = setup(vi.fn().mockRejectedValue(failure(429, 'Please wait 30 seconds before requesting another code.', 'EMAIL_CODE_COOLDOWN')));
    await act(async () => {
      await result.current.sendCode();
    });
    expect(result.current.phase).toBe('code');
    expect(result.current.note).toBe('recently-sent');
    expect(result.current.secondsLeft).toBe(60);
    expect(result.current.problem).toBeNull();
  });

  it('shows the done view when the email turns out to be verified already', async () => {
    const { result, onVerified } = setup(vi.fn().mockRejectedValue(failure(409, 'This email is already verified.', 'EMAIL_ALREADY_VERIFIED')));
    await act(async () => {
      await result.current.sendCode();
    });
    expect(result.current.phase).toBe('done');
    expect(onVerified).toHaveBeenCalledTimes(1);
  });
});

describe('useEmailVerification: typing the code', () => {
  it('keeps only digits, at most six', async () => {
    const { result, post } = setup();
    await act(async () => {
      await result.current.changeCode('12a-3 4');
    });
    expect(result.current.code).toBe('1234');
    await act(async () => {
      await result.current.changeCode('1234');
    });
    expect(post).not.toHaveBeenCalled();
  });

  it('clears an old problem as soon as the person types again', async () => {
    const { result } = setup(vi.fn().mockRejectedValue(new Error('boom')));
    await act(async () => {
      await result.current.sendCode();
    });
    expect(result.current.problem).not.toBeNull();
    await act(async () => {
      await result.current.changeCode('1');
    });
    expect(result.current.problem).toBeNull();
  });

  it('checks the code by itself on the sixth digit', async () => {
    const post = vi.fn().mockResolvedValue({ success: true, data: { user: {} } });
    const { result, onVerified } = setup(post);
    await act(async () => {
      await result.current.changeCode('123456');
    });
    expect(post).toHaveBeenCalledWith('/api/v1/users/me/email/verify', { code: '123456' }, 'tok');
    expect(result.current.phase).toBe('done');
    expect(result.current.verifying).toBe(false);
    expect(onVerified).toHaveBeenCalledTimes(1);
  });

  it('checks a code only once even if the sixth digit arrives twice', async () => {
    const post = vi.fn().mockResolvedValue({ success: true, data: { user: {} } });
    const { result } = setup(post);
    await act(async () => {
      await Promise.all([result.current.changeCode('123456'), result.current.changeCode('123456')]);
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('clears the boxes and lets the person try again after a wrong code', async () => {
    const post = vi.fn().mockRejectedValue(failure(400, 'Incorrect code. 4 attempts left.', 'EMAIL_CODE_INVALID'));
    const { result, onVerified } = setup(post);
    await act(async () => {
      await result.current.changeCode('000000');
    });
    expect(result.current.code).toBe('');
    expect(result.current.problem).toEqual({ kind: 'retry', message: 'Incorrect code. 4 attempts left.' });
    expect(result.current.verifying).toBe(false);
    expect(result.current.phase).not.toBe('done');
    expect(onVerified).not.toHaveBeenCalled();
  });

  it('says a new code is needed when the code has expired', async () => {
    const post = vi.fn().mockRejectedValue(failure(400, 'This code has expired. Please request a new one.', 'EMAIL_CODE_EXPIRED'));
    const { result } = setup(post);
    await act(async () => {
      await result.current.changeCode('123456');
    });
    expect(result.current.code).toBe('');
    expect(result.current.problem).toEqual({ kind: 'request-new', message: 'This code has expired. Please request a new one.' });
  });
});

describe('useEmailVerification: the "sent a moment ago" note', () => {
  it('drops the note once the code turns out to be expired, because that code is dead', async () => {
    const post = vi
      .fn()
      .mockRejectedValueOnce(failure(429, 'Please wait.', 'EMAIL_CODE_COOLDOWN'))
      .mockRejectedValueOnce(failure(400, 'This code has expired. Please request a new one.', 'EMAIL_CODE_EXPIRED'));
    const { result } = setup(post);
    await act(async () => {
      await result.current.sendCode();
    });
    expect(result.current.note).toBe('recently-sent');
    await act(async () => {
      await result.current.changeCode('123456');
    });
    expect(result.current.note).toBeNull();
    expect(result.current.problem?.kind).toBe('request-new');
  });

  it('keeps the note after a wrong code, because that code is still alive', async () => {
    const post = vi
      .fn()
      .mockRejectedValueOnce(failure(429, 'Please wait.', 'EMAIL_CODE_COOLDOWN'))
      .mockRejectedValueOnce(failure(400, 'Incorrect code. 4 attempts left.', 'EMAIL_CODE_INVALID'));
    const { result } = setup(post);
    await act(async () => {
      await result.current.sendCode();
    });
    await act(async () => {
      await result.current.changeCode('000000');
    });
    expect(result.current.note).toBe('recently-sent');
  });
});
