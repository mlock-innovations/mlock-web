import { describe, expect, it, vi } from 'vitest';
import { signOutOfFirebase } from '@/lib/auth/firebase-sign-out';

const { signOut, fakeAuth } = vi.hoisted(() => ({
  signOut: vi.fn(),
  fakeAuth: { name: 'fake-auth-instance' },
}));

vi.mock('firebase/auth', () => ({ signOut }));
vi.mock('@/lib/firebase', () => ({ auth: fakeAuth }));

describe('signOutOfFirebase', () => {
  it('signs out of the Firebase auth instance the app uses', async () => {
    signOut.mockReset();
    signOut.mockResolvedValue(undefined);
    await signOutOfFirebase();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith(fakeAuth);
  });

  it('lets a Firebase failure reach the caller, which decides what to do with it', async () => {
    signOut.mockReset();
    signOut.mockRejectedValue(new Error('network down'));
    await expect(signOutOfFirebase()).rejects.toThrow('network down');
  });
});
