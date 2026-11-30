import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PhoneStep } from '@/components/auth/PhoneStep';

function renderStep(overrides: Partial<Parameters<typeof PhoneStep>[0]> = {}) {
  const onPhoneChange = vi.fn();
  const onSubmit = vi.fn();
  render(
    <PhoneStep phone="" busy={false} message={null} onPhoneChange={onPhoneChange} onSubmit={onSubmit} {...overrides} />,
  );
  return { onPhoneChange, onSubmit };
}

describe('PhoneStep', () => {
  it('asks for the mobile number, with the +91 prefix and a labelled field', () => {
    renderStep();
    expect(screen.getByRole('heading', { name: 'Sign in to MLock' })).toBeTruthy();
    expect(screen.getByText(/\+91/)).toBeTruthy();
    expect(screen.getByLabelText('Mobile number')).toBeTruthy();
  });

  it('shows the number it is given', () => {
    renderStep({ phone: '9876543210' });
    expect((screen.getByLabelText('Mobile number') as HTMLInputElement).value).toBe('9876543210');
  });

  it('reports what the person types', async () => {
    const user = userEvent.setup();
    const { onPhoneChange } = renderStep();
    await user.type(screen.getByLabelText('Mobile number'), '9');
    expect(onPhoneChange).toHaveBeenCalledWith('9');
  });

  it('submits when the button is pressed', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderStep({ phone: '9876543210' });
    await user.click(screen.getByRole('button', { name: 'Send OTP' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('submits when Enter is pressed in the field', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderStep({ phone: '9876543210' });
    await user.type(screen.getByLabelText('Mobile number'), '{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('shows a problem message as an alert', () => {
    renderStep({ message: 'That mobile number is not valid. Check it and try again.' });
    expect(screen.getByRole('alert').textContent).toBe('That mobile number is not valid. Check it and try again.');
  });

  it('is disabled and says it is sending while a request runs', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderStep({ phone: '9876543210', busy: true });
    const button = screen.getByRole('button', { name: 'Sending OTP...' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect((screen.getByLabelText('Mobile number') as HTMLInputElement).disabled).toBe(true);
    await user.click(button);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
