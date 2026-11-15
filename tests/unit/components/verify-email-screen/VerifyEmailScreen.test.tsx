import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { VerifyEmailScreen } from '@/components/verify-email-screen/VerifyEmailScreen';
import { useVerifyEmailScreen } from '@/components/verify-email-screen/useVerifyEmailScreen';
import type { VerifyEmailScreenModel } from '@/components/verify-email-screen/useVerifyEmailScreen';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push, back: vi.fn() }) }));
vi.mock('@/components/verify-email-screen/useVerifyEmailScreen', () => ({ useVerifyEmailScreen: vi.fn() }));

const T = en.verifyEmail;
const EMAIL = 'a@b.com';
const withEmail = (sentence: string): string => sentence.replace('{{email}}', EMAIL);

function show(overrides: Partial<VerifyEmailScreenModel> = {}): VerifyEmailScreenModel {
  const model: VerifyEmailScreenModel = {
    view: 'intro',
    email: EMAIL,
    retry: vi.fn(),
    code: '',
    problem: null,
    note: null,
    secondsLeft: 0,
    sending: false,
    verifying: false,
    sendCode: vi.fn().mockResolvedValue(undefined),
    changeCode: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  vi.mocked(useVerifyEmailScreen).mockReturnValue(model);
  render(<VerifyEmailScreen />);
  return model;
}

beforeEach(() => {
  push.mockReset();
});

afterEach(cleanup);

describe('VerifyEmailScreen: header', () => {
  it('shows the page name and a back arrow that goes to the profile', () => {
    show();
    expect(screen.getByText(T.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en.common.back }));
    expect(push).toHaveBeenCalledWith('/profile');
  });
});

describe('VerifyEmailScreen: loading and failing to load', () => {
  it('shows a spinner and no buttons while the email loads', () => {
    show({ view: 'loading', email: null });
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByText(T.sendCode)).toBeNull();
  });

  it('says it could not load, and offers to try again', () => {
    const model = show({ view: 'load-failed', email: null });
    expect(screen.getByText(T.loadError)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en.common.retry }));
    expect(model.retry).toHaveBeenCalledTimes(1);
  });
});

describe('VerifyEmailScreen: no email on the profile', () => {
  it('asks for an email first and only offers to go back', () => {
    show({ view: 'no-email', email: null });
    expect(screen.getByRole('heading', { name: T.noEmailTitle })).toBeTruthy();
    expect(screen.getByText(T.noEmailBody)).toBeTruthy();
    expect(screen.queryByText(T.sendCode)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: T.backToProfile }));
    expect(push).toHaveBeenCalledWith('/profile');
  });
});

describe('VerifyEmailScreen: first view', () => {
  it('explains where the code will go, with the email in bold', () => {
    show();
    expect(screen.getByRole('heading', { name: T.titleIntro })).toBeTruthy();
    expect(document.body.textContent).toContain(withEmail(T.introBody));
    expect(screen.getByText(EMAIL).tagName).toBe('STRONG');
  });

  it('sends a code when "Send code" is pressed', () => {
    const model = show();
    fireEvent.click(screen.getByRole('button', { name: T.sendCode }));
    expect(model.sendCode).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner and turns the button off while sending', () => {
    show({ sending: true });
    expect(screen.queryByText(T.sendCode)).toBeNull();
    expect((screen.getByRole('status').closest('button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the server sentence when sending failed', () => {
    show({ problem: { kind: 'show', message: 'We could not send the email.' } });
    expect(screen.getByRole('alert').textContent).toBe('We could not send the email.');
  });

  it('uses its own sentence when the failure has none', () => {
    show({ problem: { kind: 'show', message: null } });
    expect(screen.getByRole('alert').textContent).toBe(T.genericError);
  });
});

describe('VerifyEmailScreen: code view', () => {
  it('asks for the code, with the boxes ready for typing', () => {
    const model = show({ view: 'code' });
    expect(screen.getByRole('heading', { name: T.titleCode })).toBeTruthy();
    expect(document.body.textContent).toContain(withEmail(T.codeBody));
    fireEvent.change(screen.getByLabelText(T.codeLabel), { target: { value: '12' } });
    expect(model.changeCode).toHaveBeenCalledWith('12');
  });

  it('offers "Resend code" once the wait is over', () => {
    const model = show({ view: 'code' });
    expect(document.body.textContent).toContain(T.resendPrompt.trim());
    fireEvent.click(screen.getByRole('button', { name: T.resend }));
    expect(model.sendCode).toHaveBeenCalledTimes(1);
  });

  it('shows the wait, and turns resend off, while it runs', () => {
    show({ view: 'code', secondsLeft: 30 });
    const button = screen.getByRole('button', { name: T.resendIn.replace('{{n}}', '30') }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('shows "Sending…" on resend while a code is going out', () => {
    show({ view: 'code', sending: true });
    expect((screen.getByRole('button', { name: T.sending }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the "sent a moment ago" note when the server said so', () => {
    show({ view: 'code', note: 'recently-sent' });
    expect(screen.getByText(T.recentlySent)).toBeTruthy();
  });

  it('keeps Verify off until all six digits are typed', () => {
    show({ view: 'code', code: '12345' });
    expect((screen.getByRole('button', { name: T.verify }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('checks the code when Verify is pressed with six digits', () => {
    const model = show({ view: 'code', code: '123456' });
    const button = screen.getByRole('button', { name: T.verify }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    expect(model.changeCode).toHaveBeenCalledWith('123456');
  });

  it('shows a spinner and locks the boxes while checking', () => {
    show({ view: 'code', code: '123456', verifying: true });
    expect((screen.getByRole('status').closest('button') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText(T.codeLabel) as HTMLInputElement).disabled).toBe(true);
  });

  it('shows what went wrong with the code', () => {
    show({ view: 'code', problem: { kind: 'retry', message: 'Incorrect code. 3 attempts left.' } });
    expect(screen.getByRole('alert').textContent).toBe('Incorrect code. 3 attempts left.');
  });
});

describe('VerifyEmailScreen: done', () => {
  it('confirms the email is verified and offers Done', () => {
    show({ view: 'done' });
    expect(screen.getByRole('heading', { name: T.titleDone })).toBeTruthy();
    expect(document.body.textContent).toContain(withEmail(T.doneBody));
    expect(screen.queryByLabelText(T.codeLabel)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: T.done }));
    expect(push).toHaveBeenCalledWith('/profile');
  });
});
