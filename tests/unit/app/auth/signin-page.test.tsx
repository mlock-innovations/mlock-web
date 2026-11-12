import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SignInPage from '@/app/auth/signin/page';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { createAuthController, type AuthController } from '@/lib/auth/auth-controller';
import type { StoredSession } from '@/lib/auth/session-storage';
import type { SignInFlow, SignInFlowState } from '@/lib/auth/sign-in-flow';
import { SESSION_ENDED_MESSAGE } from '@/lib/auth/sign-in-problems';

const { router, useSignIn, useCountdown } = vi.hoisted(() => ({
  router: { replace: vi.fn(), push: vi.fn() },
  useSignIn: vi.fn(),
  useCountdown: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock('@/lib/auth/use-sign-in', () => ({ useSignIn }));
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
  return flow;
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
      <SignInPage />
    </AuthProvider>,
  );
}

// The counting itself is tested with the hook. Here the page only decides when to start it.
function mockCountdown(secondsLeft: number) {
  const start = vi.fn();
  useCountdown.mockReturnValue({ secondsLeft, start });
  return start;
}

describe('SignInPage', () => {
  beforeEach(() => {
    router.replace.mockClear();
    useSignIn.mockReset();
    mockCountdown(0);
  });

  it('shows a spinner and does not redirect while the stored session is being read', () => {
    mockSignIn(PHONE_STEP);
    renderPage(makeController(null, { started: false }));
    expect(screen.queryByRole('heading', { name: 'Sign in to MLock' })).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('sends a signed-in person to the dashboard', () => {
    mockSignIn(PHONE_STEP);
    renderPage(makeController({ token: 'tok-1', userId: 'u1' }));
    expect(router.replace).toHaveBeenCalledWith('/dashboard');
    expect(screen.queryByRole('heading', { name: 'Sign in to MLock' })).toBeNull();
  });

  it('shows the phone step to a signed-out person, with the bot-check element on the page', () => {
    mockSignIn(PHONE_STEP);
    renderPage(makeController(null));
    expect(screen.getByRole('heading', { name: 'Sign in to MLock' })).toBeTruthy();
    expect(document.getElementById('recaptcha-container')).not.toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('keeps the bot-check element on the page during the code step too', () => {
    mockSignIn(CODE_STEP);
    renderPage(makeController(null));
    expect(document.getElementById('recaptcha-container')).not.toBeNull();
  });

  it('shows the code step when the flow is on it', () => {
    mockSignIn(CODE_STEP);
    renderPage(makeController(null));
    expect(screen.getByRole('heading', { name: 'Enter OTP' })).toBeTruthy();
  });

  it('shows the flow problem as an alert', () => {
    mockSignIn({ ...PHONE_STEP, problem: { kind: 'rate-limited', message: 'Too many attempts. Please wait a few minutes and try again.' } });
    renderPage(makeController(null));
    expect(screen.getByRole('alert').textContent).toBe('Too many attempts. Please wait a few minutes and try again.');
  });

  it('sends the code when Send OTP is pressed', async () => {
    const user = userEvent.setup();
    const flow = mockSignIn(PHONE_STEP);
    renderPage(makeController(null));
    await user.click(screen.getByRole('button', { name: 'Send OTP' }));
    expect(flow.sendCode).toHaveBeenCalledTimes(1);
  });

  it('explains that the session ended, and stops saying so once the person starts typing', async () => {
    const user = userEvent.setup();
    const flow = mockSignIn(PHONE_STEP);
    const controller = makeController({ token: 'tok-1', userId: 'u1' });
    renderPage(controller);
    await act(async () => {
      await controller.handleSessionRejected('tok-1');
    });
    expect(screen.getByRole('alert').textContent).toBe(SESSION_ENDED_MESSAGE);

    await user.type(screen.getByLabelText('Mobile number'), '9');
    expect(flow.setPhone).toHaveBeenCalledWith('9');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('SignInPage: resend countdown', () => {
  beforeEach(() => {
    router.replace.mockClear();
    useSignIn.mockReset();
  });

  it('starts the 30 second wait when the code step appears', () => {
    mockSignIn(CODE_STEP);
    const start = mockCountdown(0);
    renderPage(makeController(null));
    expect(start).toHaveBeenCalledWith(30);
  });

  it('does not start a wait on the phone step', () => {
    mockSignIn(PHONE_STEP);
    const start = mockCountdown(0);
    renderPage(makeController(null));
    expect(start).not.toHaveBeenCalled();
  });

  it('shows the seconds left on the resend button', () => {
    mockSignIn(CODE_STEP);
    mockCountdown(12);
    renderPage(makeController(null));
    expect(screen.getByRole('button', { name: 'Resend OTP in 12s' })).toBeTruthy();
  });

  it('asks for a new code and waits again when the resend works', async () => {
    const user = userEvent.setup();
    const flow = mockSignIn(CODE_STEP);
    const start = mockCountdown(0);
    renderPage(makeController(null));
    start.mockClear();
    await user.click(screen.getByRole('button', { name: 'Resend OTP' }));
    expect(flow.resendCode).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledWith(30);
  });

  it('does not restart the wait when the resend fails', async () => {
    const user = userEvent.setup();
    const failed: SignInFlowState = {
      ...CODE_STEP,
      problem: { kind: 'rate-limited', message: 'Too many attempts. Please wait a few minutes and try again.' },
    };
    const flow = mockSignIn(failed);
    const start = mockCountdown(0);
    renderPage(makeController(null));
    start.mockClear();
    await user.click(screen.getByRole('button', { name: 'Resend OTP' }));
    expect(flow.resendCode).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });
});
