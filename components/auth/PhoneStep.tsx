import { ProblemBanner } from './ProblemBanner';

interface PhoneStepProps {
  readonly phone: string;
  readonly busy: boolean;
  readonly message: string | null;
  readonly onPhoneChange: (raw: string) => void;
  readonly onSubmit: () => void;
}

/** The first sign-in step: the mobile number. It only shows what it is given and reports what the person does. */
export function PhoneStep({ phone, busy, message, onPhoneChange, onSubmit }: PhoneStepProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', color: 'var(--black)', marginBottom: '8px', letterSpacing: '-0.3px' }}>
        Sign in to MLock
      </h1>
      <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '28px', lineHeight: 1.5 }}>
        Enter your mobile number. We will send you a one-time password.
      </p>

      <div style={{ marginBottom: '16px' }}>
        <label
          htmlFor="phone-number"
          style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--black)', marginBottom: '8px', letterSpacing: '0.02em' }}
        >
          Mobile number
        </label>
        <div style={{ display: 'flex', alignItems: 'center', border: '1px solid rgba(0,0,0,0.12)', borderRadius: '10px', overflow: 'hidden', background: '#fff' }}>
          <div style={{ padding: '12px 14px', borderRight: '1px solid rgba(0,0,0,0.08)', fontSize: '14px', color: 'var(--gray)', fontWeight: 500, background: 'var(--gray-light)', whiteSpace: 'nowrap' }}>
            🇮🇳 +91
          </div>
          <input
            id="phone-number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="98765 43210"
            value={phone}
            disabled={busy}
            onChange={(event) => {
              onPhoneChange(event.target.value);
            }}
            style={{ flex: 1, padding: '12px 14px', border: 'none', outline: 'none', fontSize: '15px', color: 'var(--black)', background: 'transparent', fontFamily: 'var(--font-sans)' }}
          />
        </div>
      </div>

      <ProblemBanner message={message} />

      <button
        type="submit"
        disabled={busy}
        style={{ width: '100%', padding: '13px', background: busy ? 'rgba(0,113,227,0.6)' : 'var(--blue)', color: '#fff', border: 'none', borderRadius: '980px', fontSize: '15px', fontWeight: 500, cursor: busy ? 'not-allowed' : 'pointer', transition: 'background 0.2s', fontFamily: 'var(--font-sans)' }}
      >
        {busy ? 'Sending OTP...' : 'Send OTP'}
      </button>
    </form>
  );
}
