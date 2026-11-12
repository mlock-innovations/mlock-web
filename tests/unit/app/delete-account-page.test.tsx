import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteAccountPage from '@/app/delete-account/page';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { ApiError } from '@/lib/api-error';
import { createAuthController, type AuthController } from '@/lib/auth/auth-controller';
import type { StoredSession } from '@/lib/auth/session-storage';
import type { SignInFlow, SignInFlowState } from '@/lib/auth/sign-in-flow';

const { apiDelete, signOut, useSignIn, useCountdown } = vi.hoisted(() => ({
  apiDelete: vi.fn(),
  signOut: vi.fn(),
  useSignIn: vi.fn(),
  useCountdown: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock('@/lib/api', () => ({ api: { delete: apiDelete } }));
vi.mock('@/lib/auth/use-sign-in', () => ({ useSignIn }));
vi.mock('@/lib/auth/use-sign-out', () => ({ useSignOut: () => signOut }));
vi.mock('@/lib/use-countdown', () => ({ useCountdown }));

const PHONE_STEP: SignInFlowState = { step: 'phone', phone: '', code: '', busy: false, problem: null };
const CODE_STEP: SignInFlowState = { step: 'otp', phone: '9876543210', code: '', busy: false, problem: null };

function mockSignIn(state: SignInFlowState) {
  const flow: SignInFlow = {
    getState: () => state,
    subscribe: () => () => undefined,
    setPhone: vi.fn(),
    setCode: vi.fn(),
    sendCode: vi.fn(() => Promise.resolve()),
    resendCode: vi.fn(() => Promise.resolve()),
    verify: vi.fn(() => Promise.resolve()),
    goBack: vi.fn(),
  };
  useSignIn.mockReturnValue({ state, flow });
}

function makeController(initial: StoredSession | null, options: { started?: boolean } = {}): AuthController {
  let stored: StoredSession | null = initial;
  const real = createAuthController({
    storage: {
      read: () => stored,
      write: (session) => {
        stored = { token: session.token, userId: session.userId };
        return true;
      },
      clear: () => {
        stored = null;
      },
      onChange: () => () => undefined,
    },
    firebaseSignOut: () => Promise.resolve(),
    onSessionEnded: () => undefined,
  });
  // A controller that never starts stays in the "loading" state.
  return options.started === false ? { ...real, start: () => () => undefined } : real;
}

function renderPage(controller: AuthController) {
  return render(
    <AuthProvider controller={controller}>
      <DeleteAccountPage />
    </AuthProvider>,
  );
}

async function typeConfirmAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Type DELETE to confirm'), 'DELETE');
  await user.click(screen.getByRole('button', { name: 'Delete my account' }));
}

const SIGNED_IN: StoredSession = { token: 'tok-1', userId: 'u1' };

describe('DeleteAccountPage', () => {
  beforeEach(() => {
    apiDelete.mockReset().mockResolvedValue({});
    signOut.mockReset().mockResolvedValue(undefined);
    useSignIn.mockReset();
    useCountdown.mockReturnValue({ secondsLeft: 0, start: vi.fn() });
  });

  it('shows only a spinner while the stored session is being read', () => {
    mockSignIn(PHONE_STEP);
    renderPage(makeController(null, { started: false }));
    expect(screen.queryByRole('heading', { name: 'Delete your MLock account' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Sign in to MLock' })).toBeNull();
  });

  it('explains the deletion and asks a signed-out person to sign in first', () => {
    mockSignIn(PHONE_STEP);
    renderPage(makeController(null));
    expect(screen.getByRole('heading', { name: 'Delete your MLock account' })).toBeTruthy();
    expect(screen.getByText(/Your name, phone number, email address and profile photo/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Sign in to MLock' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Delete my account' })).toBeNull();
    expect(document.getElementById('recaptcha-container')).not.toBeNull();
  });

  it('keeps the bot-check element on the page during the code step', () => {
    mockSignIn(CODE_STEP);
    renderPage(makeController(null));
    expect(document.getElementById('recaptcha-container')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete my account' })).toBeNull();
  });

  it('shows the confirmation, and no sign-in, to a signed-in person', () => {
    mockSignIn(PHONE_STEP);
    renderPage(makeController(SIGNED_IN));
    expect(screen.getByRole('heading', { name: 'Delete your MLock account' })).toBeTruthy();
    expect(screen.getByLabelText('Type DELETE to confirm')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Sign in to MLock' })).toBeNull();
  });

  it('keeps the button disabled until DELETE is typed exactly, and calls nothing meanwhile', async () => {
    mockSignIn(PHONE_STEP);
    const user = userEvent.setup();
    renderPage(makeController(SIGNED_IN));
    const input = screen.getByLabelText('Type DELETE to confirm');
    const button = screen.getByRole('button', { name: 'Delete my account' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await user.type(input, 'delete');
    expect(button.disabled).toBe(true);
    await user.clear(input);
    await user.type(input, 'DELETE');
    expect(button.disabled).toBe(false);
    expect(apiDelete).not.toHaveBeenCalled();
  });

  it('deletes the signed-in person\u2019s own account with their token', async () => {
    mockSignIn(PHONE_STEP);
    const user = userEvent.setup();
    renderPage(makeController(SIGNED_IN));
    await typeConfirmAndSubmit(user);
    expect(apiDelete).toHaveBeenCalledWith('/api/v1/users/me', 'tok-1');
  });

  it('says the account is deleted and signs the person out', async () => {
    mockSignIn(PHONE_STEP);
    const user = userEvent.setup();
    renderPage(makeController(SIGNED_IN));
    await typeConfirmAndSubmit(user);
    expect(await screen.findByRole('heading', { name: 'Your account has been deleted' })).toBeTruthy();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('Type DELETE to confirm')).toBeNull();
  });

  it('shows the server\u2019s reason when deletion is refused, and stays signed in', async () => {
    mockSignIn(PHONE_STEP);
    const reason = 'You have a booking in progress. Finish or cancel it before deleting your account.';
    apiDelete.mockRejectedValue(new ApiError(409, reason, undefined, { code: 'ACCOUNT_HAS_LIVE_BOOKING' }));
    const user = userEvent.setup();
    renderPage(makeController(SIGNED_IN));
    await typeConfirmAndSubmit(user);
    expect(await screen.findByText(reason)).toBeTruthy();
    expect(signOut).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Your account has been deleted' })).toBeNull();
  });

  it('shows a general message when the request fails for another reason', async () => {
    mockSignIn(PHONE_STEP);
    apiDelete.mockRejectedValue(new Error('network down'));
    const user = userEvent.setup();
    renderPage(makeController(SIGNED_IN));
    await typeConfirmAndSubmit(user);
    expect(await screen.findByText(/We could not delete your account/)).toBeTruthy();
    expect(signOut).not.toHaveBeenCalled();
  });
});
