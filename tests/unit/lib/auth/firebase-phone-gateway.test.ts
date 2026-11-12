import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFirebasePhoneGateway } from '@/lib/auth/firebase-phone-gateway';

const { verifierCreated, verifierClear, signInWithPhoneNumber, fakeAuth } = vi.hoisted(() => ({
  verifierCreated: vi.fn(),
  verifierClear: vi.fn(),
  signInWithPhoneNumber: vi.fn(),
  fakeAuth: { name: 'fake-auth-instance' },
}));

vi.mock('firebase/auth', () => ({
  RecaptchaVerifier: class {
    clear = verifierClear;
    constructor(...args: unknown[]) {
      verifierCreated(...args);
    }
  },
  signInWithPhoneNumber,
}));
vi.mock('@/lib/firebase', () => ({ auth: fakeAuth }));

const firebaseUser = { uid: 'firebase-uid-1', getIdToken: () => Promise.resolve('id-token') };

describe('createFirebasePhoneGateway', () => {
  beforeEach(() => {
    verifierCreated.mockReset();
    verifierClear.mockReset();
    signInWithPhoneNumber.mockReset();
    signInWithPhoneNumber.mockResolvedValue({ confirm: () => Promise.resolve({ user: firebaseUser }) });
  });

  it('sends the code through an invisible reCAPTCHA on the given element', async () => {
    const gateway = createFirebasePhoneGateway('recaptcha-container');
    await gateway.sendCode('+919876543210');
    expect(verifierCreated).toHaveBeenCalledWith(fakeAuth, 'recaptcha-container', { size: 'invisible' });
    expect(signInWithPhoneNumber).toHaveBeenCalledWith(
      fakeAuth,
      '+919876543210',
      expect.objectContaining({ clear: verifierClear }),
    );
  });

  it('gives back a session whose confirm returns the Firebase user', async () => {
    const gateway = createFirebasePhoneGateway('recaptcha-container');
    const session = await gateway.sendCode('+919876543210');
    await expect(session.confirm('123456')).resolves.toBe(firebaseUser);
  });

  it('passes the failure on unchanged and clears the reCAPTCHA so the next try starts clean', async () => {
    const failure = Object.assign(new Error('Firebase: Error (auth/too-many-requests).'), { code: 'auth/too-many-requests' });
    signInWithPhoneNumber.mockRejectedValueOnce(failure);
    const gateway = createFirebasePhoneGateway('recaptcha-container');
    await expect(gateway.sendCode('+919876543210')).rejects.toBe(failure);
    expect(verifierClear).toHaveBeenCalledTimes(1);
  });

  it('clears the previous reCAPTCHA before creating a fresh one for the next send', async () => {
    const gateway = createFirebasePhoneGateway('recaptcha-container');
    await gateway.sendCode('+919876543210');
    expect(verifierClear).not.toHaveBeenCalled();
    await gateway.sendCode('+919876543210');
    expect(verifierClear).toHaveBeenCalledTimes(1);
    expect(verifierCreated).toHaveBeenCalledTimes(2);
  });

  it('clears the reCAPTCHA when disposed, and disposing twice is harmless', async () => {
    const gateway = createFirebasePhoneGateway('recaptcha-container');
    await gateway.sendCode('+919876543210');
    gateway.dispose();
    gateway.dispose();
    expect(verifierClear).toHaveBeenCalledTimes(1);
  });

  it('does nothing when disposed before anything was sent', () => {
    const gateway = createFirebasePhoneGateway('recaptcha-container');
    gateway.dispose();
    expect(verifierClear).not.toHaveBeenCalled();
  });
});
