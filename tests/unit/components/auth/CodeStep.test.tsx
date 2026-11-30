import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CodeStep } from '@/components/auth/CodeStep';

function renderStep(overrides: Partial<Parameters<typeof CodeStep>[0]> = {}) {
  const handlers = {
    onCodeChange: vi.fn(),
    onVerify: vi.fn(),
    onResend: vi.fn(),
    onBack: vi.fn(),
  };
  render(
    <CodeStep
      phone="9876543210"
      code=""
      busy={false}
      message={null}
      resendSecondsLeft={0}
      {...handlers}
      {...overrides}
    />,
  );
  return handlers;
}

describe('CodeStep', () => {
  it('says where the code was sent, with the number spaced like on the phone', () => {
    renderStep();
    expect(screen.getByRole('heading', { name: 'Enter OTP' })).toBeTruthy();
    expect(screen.getByText('+91 98765 43210')).toBeTruthy();
  });

  it('has a labelled code field that is focused and offers the SMS code', () => {
    renderStep();
    const field = screen.getByLabelText('One-time password') as HTMLInputElement;
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute('autocomplete')).toBe('one-time-code');
  });

  it('reports what the person types', async () => {
    const user = userEvent.setup();
    const { onCodeChange } = renderStep();
    await user.type(screen.getByLabelText('One-time password'), '1');
    expect(onCodeChange).toHaveBeenCalledWith('1');
  });

  it('keeps Verify disabled until six digits are typed', () => {
    renderStep({ code: '12345' });
    expect((screen.getByRole('button', { name: 'Verify OTP' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('verifies when the button is pressed with six digits', async () => {
    const user = userEvent.setup();
    const { onVerify } = renderStep({ code: '123456' });
    await user.click(screen.getByRole('button', { name: 'Verify OTP' }));
    expect(onVerify).toHaveBeenCalledTimes(1);
  });

  it('verifies when Enter is pressed in the field with six digits', async () => {
    const user = userEvent.setup();
    const { onVerify } = renderStep({ code: '123456' });
    await user.type(screen.getByLabelText('One-time password'), '{Enter}');
    expect(onVerify).toHaveBeenCalledTimes(1);
  });

  it('is disabled and says it is verifying while a request runs', () => {
    renderStep({ code: '123456', busy: true });
    expect((screen.getByRole('button', { name: 'Verifying...' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('One-time password') as HTMLInputElement).disabled).toBe(true);
  });

  it('shows a problem message as an alert', () => {
    renderStep({ message: 'That code is not correct. Check it and try again.' });
    expect(screen.getByRole('alert').textContent).toBe('That code is not correct. Check it and try again.');
  });

  it('goes back without submitting when Change number is pressed', async () => {
    const user = userEvent.setup();
    const { onBack, onVerify } = renderStep({ code: '123456' });
    await user.click(screen.getByRole('button', { name: 'Change number' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onVerify).not.toHaveBeenCalled();
  });
});

describe('CodeStep: resend', () => {
  it('resends when there is no countdown left', async () => {
    const user = userEvent.setup();
    const { onResend } = renderStep();
    await user.click(screen.getByRole('button', { name: 'Resend OTP' }));
    expect(onResend).toHaveBeenCalledTimes(1);
  });

  it('shows the seconds left and does not resend while counting down', async () => {
    const user = userEvent.setup();
    const { onResend } = renderStep({ resendSecondsLeft: 25 });
    const button = screen.getByRole('button', { name: 'Resend OTP in 25s' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await user.click(button);
    expect(onResend).not.toHaveBeenCalled();
  });

  it('does not resend while another request is running', () => {
    renderStep({ busy: true });
    expect((screen.getByRole('button', { name: 'Resend OTP' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
