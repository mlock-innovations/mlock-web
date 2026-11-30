import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { EmailReminderCard } from '@/components/verify-email-screen/EmailReminderCard';

afterEach(cleanup);

describe('EmailReminderCard', () => {
  it('asks the person to verify, naming the email', () => {
    render(<EmailReminderCard email="a@b.com" />);
    expect(screen.getByText(en.verifyEmail.reminderTitle)).toBeTruthy();
    expect(screen.getByText('Confirm a@b.com is yours')).toBeTruthy();
  });

  it('is a link to the Verify Email page', () => {
    render(<EmailReminderCard email="a@b.com" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/profile/verify-email');
  });

  it('shows an email with an apostrophe as typed, not as an escaped code', () => {
    render(<EmailReminderCard email="o'brien@x.com" />);
    expect(screen.getByText("Confirm o'brien@x.com is yours")).toBeTruthy();
  });

  it('keeps the subtitle on one line, cutting a long email short', () => {
    render(<EmailReminderCard email="a-very-long-address-indeed@some-long-domain.example.com" />);
    expect(screen.getByText(/Confirm a-very-long-address-indeed/).className).toContain('truncate');
  });
});
