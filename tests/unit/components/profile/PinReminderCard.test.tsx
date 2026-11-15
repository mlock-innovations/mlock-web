import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { PinReminderCard } from '@/components/profile/PinReminderCard';

afterEach(cleanup);

describe('PinReminderCard', () => {
  it('invites a person with no PIN to set one, and opens the create page', () => {
    render(<PinReminderCard mode="create" />);
    expect(screen.getByText(en.pin.reminderCreateTitle)).toBeTruthy();
    expect(screen.getByText(en.pin.reminderCreateSub)).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/profile/pin?mode=create');
  });

  it('asks a person with a temporary PIN to change it, and opens the change page', () => {
    render(<PinReminderCard mode="change" />);
    expect(screen.getByText(en.pin.reminderChangeTitle)).toBeTruthy();
    expect(screen.getByText(en.pin.reminderChangeSub)).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/profile/pin?mode=change');
  });
});
