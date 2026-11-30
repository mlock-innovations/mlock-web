import { describe, expect, it, vi } from 'vitest';
import { createSignInFlow, type CodeSession } from '@/lib/auth/sign-in-flow';
import type { ExchangeableUser, SessionExchanger } from '@/lib/auth/session-exchange';

function firebaseError(code: string): Error {
  return Object.assign(new Error(`Firebase: Error (${code}).`), { code });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setup() {
  const user: ExchangeableUser = { uid: 'firebase-uid-1', getIdToken: () => Promise.resolve('firebase-id-token') };
  const confirm = vi.fn<(code: string) => Promise<ExchangeableUser>>(() => Promise.resolve(user));
  const sendCode = vi.fn<(phoneNumber: string) => Promise<CodeSession>>(() => Promise.resolve({ confirm }));
  const exchange = vi.fn<SessionExchanger>(() => Promise.resolve({ kind: 'ok', sessionToken: 'tok', userId: 'u1' }));
  const signIn = vi.fn<(session: { readonly token: string; readonly userId: string }) => void>();
  const firebaseSignOut = vi.fn<() => Promise<void>>(() => Promise.resolve());
  const flow = createSignInFlow({ gateway: { sendCode }, exchange, signIn, firebaseSignOut });
  return { flow, user, confirm, sendCode, exchange, signIn, firebaseSignOut };
}

type Setup = ReturnType<typeof setup>;

async function reachCodeStep(s: Setup): Promise<void> {
  s.flow.setPhone('9876543210');
  await s.flow.sendCode();
  s.flow.setCode('123456');
}

describe('createSignInFlow: input', () => {
  it('starts on the phone step with nothing typed', () => {
    expect(setup().flow.getState()).toEqual({ step: 'phone', phone: '', code: '', busy: false, problem: null });
  });

  it('keeps only digits, at most 10 for the phone and 6 for the code', () => {
    const { flow } = setup();
    flow.setPhone('98a76-54321 99');
    flow.setCode('12 34-56 78');
    expect(flow.getState().phone).toBe('9876543219');
    expect(flow.getState().code).toBe('123456');
  });

  it('clears the problem when the person types again', async () => {
    const { flow } = setup();
    await flow.sendCode();
    expect(flow.getState().problem).not.toBeNull();
    flow.setPhone('9');
    expect(flow.getState().problem).toBeNull();
  });
});

describe('createSignInFlow: sending the code', () => {
  it.each(['', '987654321', '5876543210', '0000000000'])('rejects the number "%s" without contacting Firebase', async (phone) => {
    const { flow, sendCode } = setup();
    flow.setPhone(phone);
    await flow.sendCode();
    expect(sendCode).not.toHaveBeenCalled();
    expect(flow.getState().step).toBe('phone');
    expect(flow.getState().problem?.kind).toBe('invalid-phone');
  });

  it('sends the number with +91 and moves to the code step', async () => {
    const { flow, sendCode } = setup();
    flow.setPhone('9876543210');
    await flow.sendCode();
    expect(sendCode).toHaveBeenCalledWith('+919876543210');
    expect(flow.getState()).toMatchObject({ step: 'otp', code: '', busy: false, problem: null });
  });

  it('stays on the phone step and explains when Firebase refuses', async () => {
    const { flow, sendCode } = setup();
    sendCode.mockRejectedValueOnce(firebaseError('auth/too-many-requests'));
    flow.setPhone('9876543210');
    await flow.sendCode();
    expect(flow.getState()).toMatchObject({ step: 'phone', busy: false });
    expect(flow.getState().problem?.kind).toBe('rate-limited');
  });

  it('is busy while sending and ignores a second press', async () => {
    const { flow, sendCode, confirm } = setup();
    const pending = deferred<CodeSession>();
    sendCode.mockReturnValueOnce(pending.promise);
    flow.setPhone('9876543210');
    const first = flow.sendCode();
    expect(flow.getState().busy).toBe(true);
    await flow.sendCode();
    expect(sendCode).toHaveBeenCalledTimes(1);
    pending.resolve({ confirm });
    await first;
    expect(flow.getState().busy).toBe(false);
    expect(flow.getState().step).toBe('otp');
  });
});

describe('createSignInFlow: verifying the code', () => {
  it('signs in with the token and user id from the server', async () => {
    const s = setup();
    await reachCodeStep(s);
    await s.flow.verify();
    expect(s.confirm).toHaveBeenCalledWith('123456');
    expect(s.exchange).toHaveBeenCalledWith(s.user);
    expect(s.signIn).toHaveBeenCalledWith({ token: 'tok', userId: 'u1' });
    expect(s.flow.getState()).toMatchObject({ busy: false, problem: null });
  });

  it('does nothing until six digits are typed', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.flow.setCode('123');
    await s.flow.verify();
    expect(s.confirm).not.toHaveBeenCalled();
  });

  it('ignores a second press while verifying', async () => {
    const s = setup();
    await reachCodeStep(s);
    const pending = deferred<ExchangeableUser>();
    s.confirm.mockReturnValueOnce(pending.promise);
    const first = s.flow.verify();
    await s.flow.verify();
    expect(s.confirm).toHaveBeenCalledTimes(1);
    pending.resolve(s.user);
    await first;
    expect(s.signIn).toHaveBeenCalledTimes(1);
  });

  it('clears a wrong code and never contacts the server', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.confirm.mockRejectedValueOnce(firebaseError('auth/invalid-verification-code'));
    await s.flow.verify();
    expect(s.flow.getState().problem?.kind).toBe('code-wrong');
    expect(s.flow.getState().code).toBe('');
    expect(s.exchange).not.toHaveBeenCalled();
    expect(s.signIn).not.toHaveBeenCalled();
  });

  it('clears an expired code too', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.confirm.mockRejectedValueOnce(firebaseError('auth/code-expired'));
    await s.flow.verify();
    expect(s.flow.getState().problem?.kind).toBe('code-expired');
    expect(s.flow.getState().code).toBe('');
  });

  it('keeps the code when the network failed, so the person can press Verify again', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.confirm.mockRejectedValueOnce(firebaseError('auth/network-request-failed'));
    await s.flow.verify();
    expect(s.flow.getState().problem?.kind).toBe('network');
    expect(s.flow.getState().code).toBe('123456');
  });
});

describe('createSignInFlow: when MLock server does not answer', () => {
  it('keeps the code, and a second press retries only the exchange', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.exchange.mockResolvedValueOnce({ kind: 'unavailable' });
    await s.flow.verify();
    expect(s.flow.getState().problem?.kind).toBe('unavailable');
    expect(s.flow.getState().code).toBe('123456');
    expect(s.signIn).not.toHaveBeenCalled();

    await s.flow.verify();
    expect(s.confirm).toHaveBeenCalledTimes(1);
    expect(s.exchange).toHaveBeenCalledTimes(2);
    expect(s.signIn).toHaveBeenCalledWith({ token: 'tok', userId: 'u1' });
    expect(s.flow.getState().problem).toBeNull();
  });

  it('confirms a different code afresh instead of reusing the earlier one', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.exchange.mockResolvedValueOnce({ kind: 'unavailable' });
    await s.flow.verify();
    s.flow.setCode('654321');
    await s.flow.verify();
    expect(s.confirm).toHaveBeenCalledTimes(2);
    expect(s.confirm).toHaveBeenLastCalledWith('654321');
  });
});

describe('createSignInFlow: when MLock server refuses the account', () => {
  it('signs out of Firebase, returns to the phone step and explains', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.exchange.mockResolvedValueOnce({ kind: 'rejected', status: 401 });
    await s.flow.verify();
    expect(s.firebaseSignOut).toHaveBeenCalledTimes(1);
    expect(s.signIn).not.toHaveBeenCalled();
    expect(s.flow.getState()).toMatchObject({ step: 'phone', code: '', busy: false });
    expect(s.flow.getState().problem?.kind).toBe('rejected');
  });

  it('still returns to the phone step if signing out of Firebase fails', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.exchange.mockResolvedValueOnce({ kind: 'rejected', status: 401 });
    s.firebaseSignOut.mockRejectedValueOnce(new Error('offline'));
    await s.flow.verify();
    expect(s.flow.getState().step).toBe('phone');
    expect(s.flow.getState().problem?.kind).toBe('rejected');
  });
});

describe('createSignInFlow: resend and going back', () => {
  it('asks Firebase for a new code, clears the typed one, and stays on the code step', async () => {
    const s = setup();
    await reachCodeStep(s);
    await s.flow.resendCode();
    expect(s.sendCode).toHaveBeenCalledTimes(2);
    expect(s.flow.getState()).toMatchObject({ step: 'otp', code: '', problem: null });
  });

  it('stays on the code step and explains when the resend fails', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.sendCode.mockRejectedValueOnce(firebaseError('auth/too-many-requests'));
    await s.flow.resendCode();
    expect(s.flow.getState().step).toBe('otp');
    expect(s.flow.getState().problem?.kind).toBe('rate-limited');
  });

  it('does nothing when resend is pressed on the phone step', async () => {
    const s = setup();
    await s.flow.resendCode();
    expect(s.sendCode).not.toHaveBeenCalled();
  });

  it('goes back to the phone step and clears the code and any problem', async () => {
    const s = setup();
    await reachCodeStep(s);
    s.confirm.mockRejectedValueOnce(firebaseError('auth/network-request-failed'));
    await s.flow.verify();
    s.flow.goBack();
    expect(s.flow.getState()).toMatchObject({ step: 'phone', phone: '9876543210', code: '', problem: null });
  });
});

describe('createSignInFlow: subscriptions', () => {
  it('tells listeners about changes and stops after unsubscribing', () => {
    const { flow } = setup();
    const listener = vi.fn();
    const unsubscribe = flow.subscribe(listener);
    flow.setPhone('9');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    flow.setPhone('98');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps the very same state object when nothing changed', () => {
    const { flow } = setup();
    flow.setPhone('9876543210');
    const before = flow.getState();
    flow.setPhone('9876543210');
    expect(flow.getState()).toBe(before);
  });
});
