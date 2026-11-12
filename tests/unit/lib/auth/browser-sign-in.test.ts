import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrowserSignIn } from '@/lib/auth/browser-sign-in';
import { RECAPTCHA_CONTAINER_ID } from '@/lib/auth/recaptcha-container';

const { post, gateway, createGateway } = vi.hoisted(() => {
  const user = { uid: 'firebase-uid-1', getIdToken: () => Promise.resolve('firebase-id-token') };
  const fakeGateway = {
    sendCode: () => Promise.resolve({ confirm: () => Promise.resolve(user) }),
    dispose: () => undefined,
  };
  return { post: vi.fn(), gateway: fakeGateway, createGateway: vi.fn(() => fakeGateway) };
});

vi.mock('@/lib/api', () => ({ api: { post } }));
vi.mock('@/lib/auth/firebase-phone-gateway', () => ({ createFirebasePhoneGateway: createGateway }));
vi.mock('@/lib/auth/firebase-sign-out', () => ({ signOutOfFirebase: () => Promise.resolve() }));

describe('createBrowserSignIn', () => {
  beforeEach(() => {
    post.mockReset();
    createGateway.mockClear();
  });

  it('attaches the bot check to the element the sign-in page renders', () => {
    createBrowserSignIn({ signIn: vi.fn() });
    expect(RECAPTCHA_CONTAINER_ID).toBe('recaptcha-container');
    expect(createGateway).toHaveBeenCalledWith(RECAPTCHA_CONTAINER_ID);
  });

  it('signs the app in with the session the server returns for the Firebase user', async () => {
    post.mockResolvedValue({ success: true, data: { sessionToken: 'session-token-1', user: { userId: 'user-1' } } });
    const controller = { signIn: vi.fn() };
    const { flow } = createBrowserSignIn(controller);

    flow.setPhone('9876543210');
    await flow.sendCode();
    flow.setCode('123456');
    await flow.verify();

    expect(post).toHaveBeenCalledTimes(1);
    const [path, body] = post.mock.calls[0] as [string, unknown];
    expect(path).toContain('/auth/login');
    expect(body).toEqual({ idToken: 'firebase-id-token' });
    expect(controller.signIn).toHaveBeenCalledWith({ token: 'session-token-1', userId: 'user-1' });
    expect(flow.getState().problem).toBeNull();
  });

  it('removes the bot check from the page when disposed', () => {
    const dispose = vi.spyOn(gateway, 'dispose');
    const browserSignIn = createBrowserSignIn({ signIn: vi.fn() });
    browserSignIn.dispose();
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
