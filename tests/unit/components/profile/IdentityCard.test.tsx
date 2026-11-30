import '@/lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IdentityCard } from '@/components/profile/IdentityCard';
import { AVATAR_PRESETS } from '@/lib/avatar/presets';

const preset = AVATAR_PRESETS[2];

function setup(overrides: { email?: string | null; emailVerified?: boolean } = {}) {
  const onEdit = vi.fn();
  render(
    <IdentityCard
      displayName="Asha Rao"
      phoneNumber="+919876543210"
      email={overrides.email === undefined ? 'asha@example.com' : overrides.email}
      emailVerified={overrides.emailVerified ?? false}
      preset={preset}
      onEdit={onEdit}
    />,
  );
  return { onEdit };
}

describe('IdentityCard', () => {
  it('shows the name and the phone number', () => {
    setup();
    expect(screen.getByText('Asha Rao')).toBeTruthy();
    expect(screen.getByText('+919876543210')).toBeTruthy();
  });

  it('shows the email and no "+ Add email" link when an email is saved', () => {
    setup();
    expect(screen.getByText('asha@example.com')).toBeTruthy();
    expect(screen.queryByText('+ Add email')).toBeNull();
  });

  it('shows the verified tick only when the email is verified', () => {
    setup({ emailVerified: true });
    expect(screen.getByTestId('verified-tick')).toBeTruthy();
  });

  it('shows no tick when the email is not verified', () => {
    setup({ emailVerified: false });
    expect(screen.queryByTestId('verified-tick')).toBeNull();
  });

  it('shows "+ Add email" when there is no email, and it opens the editor', () => {
    const { onEdit } = setup({ email: null });
    fireEvent.click(screen.getByText('+ Add email'));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('treats an empty email like no email', () => {
    setup({ email: '' });
    expect(screen.getByText('+ Add email')).toBeTruthy();
  });

  it('opens the editor from the Edit button and from the pencil badge', () => {
    const { onEdit } = setup();
    fireEvent.click(screen.getByTestId('edit-button'));
    fireEvent.click(screen.getByTestId('avatar-edit-badge'));
    expect(onEdit).toHaveBeenCalledTimes(2);
  });

  it('draws the avatar in the chosen colours', () => {
    setup();
    const probe = document.createElement('div');
    probe.style.background = preset.bg;
    expect(screen.getByTestId('avatar').style.background).toBe(probe.style.background);
  });
});
