import { ProblemBanner } from './ProblemBanner';

interface CodeStepProps {
  readonly phone: string;
  readonly code: string;
  readonly busy: boolean;
  readonly message: string | null;
  /** Seconds before another code may be requested. Zero when resending is allowed. */
  readonly resendSecondsLeft: number;
  readonly onCodeChange: (raw: string) => void;
  readonly onVerify: () => void;
  readonly onResend: () => void;
  readonly onBack: () => void;
}

const CODE_LENGTH = 6;

/** 9876543210 becomes "98765 43210", the way the mobile app shows it. */
function spaced(phone: string): string {
  return phone.length > 5 ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
}

/** The second sign-in step: the one-time password. It only shows what it is given and reports what the person does. */
export function CodeStep({
  phone,
  code,
  busy,
  message,
  resendSecondsLeft,
  onCodeChange,
  onVerify,
  onResend,
  onBack,
}: CodeStepProps) {
  const cannotVerify = busy || code.length !== CODE_LENGTH;
  const cannotResend = busy || resendSecondsLeft > 0;

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: 'var(--gray)', marginBottom: '20px', padding: 0, fontFamily: 'var(--font-sans)' }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Change number
      </button>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onVerify();
        }}
      >
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', color: 'var(--black)', marginBottom: '8px', letterSpacing: '-0.3px' }}>
          Enter OTP
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '28px', lineHeight: 1.5 }}>
          We sent a 6-digit code to <strong style={{ color: 'var(--black)' }}>+91 {spaced(phone)}</strong>
        </p>

        <div style={{ marginBottom: '16px' }}>
          <label
            htmlFor="one-time-password"
            style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--black)', marginBottom: '8px', letterSpacing: '0.02em' }}
          >
            One-time password
          </label>
          <input
            id="one-time-password"
            type="tel"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="• • • • • •"
            value={code}
            disabled={busy}
            autoFocus
            onChange={(event) => {
              onCodeChange(event.target.value);
            }}
            style={{ width: '100%', padding: '14px 16px', border: '1px solid rgba(0,0,0,0.12)', borderRadius: '10px', fontSize: '22px', letterSpacing: '0.3em', textAlign: 'center', outline: 'none', color: 'var(--black)', background: '#fff', fontFamily: 'var(--font-sans)' }}
          />
        </div>

        <ProblemBanner message={message} />

        <button
          type="submit"
          disabled={cannotVerify}
          style={{ width: '100%', padding: '13px', background: cannotVerify ? 'rgba(0,113,227,0.5)' : 'var(--blue)', color: '#fff', border: 'none', borderRadius: '980px', fontSize: '15px', fontWeight: 500, cursor: cannotVerify ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}
        >
          {busy ? 'Verifying...' : 'Verify OTP'}
        </button>
      </form>

      <button
        type="button"
        onClick={onResend}
        disabled={cannotResend}
        style={{ display: 'block', margin: '16px auto 0', background: 'none', border: 'none', padding: 0, fontSize: '13px', color: cannotResend ? 'var(--gray)' : 'var(--blue)', cursor: cannotResend ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}
      >
        {resendSecondsLeft > 0 ? `Resend OTP in ${resendSecondsLeft}s` : 'Resend OTP'}
      </button>
    </div>
  );
}
