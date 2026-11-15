import '@/lib/i18n';
import { render, screen } from '@testing-library/react';
import i18n from 'i18next';
import { describe, expect, it } from 'vitest';
import { CompletingOverlay } from '@/components/booking-screen/CompletingOverlay';

function card(): HTMLElement {
  const box = screen.getByText('Completing checkout...').closest('div');
  if (box === null) throw new Error('No card around the title');
  return box;
}

describe('CompletingOverlay', () => {
  it('says what is happening, in the phone app words', () => {
    render(<CompletingOverlay />);
    expect(screen.getByText('Completing checkout...')).toBeTruthy();
    expect(screen.getByText('Payment received. Finalising your booking.')).toBeTruthy();
  });

  it('blocks the screen behind it as an alert dialog', () => {
    render(<CompletingOverlay />);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('dims the screen behind by 60%, like the phone app', () => {
    render(<CompletingOverlay />);
    expect(screen.getByRole('alertdialog').classList.contains('bg-black/60')).toBe(true);
  });

  it('is a 260px white card with 20px corners, 32px padding and 16px gaps, like the phone app', () => {
    render(<CompletingOverlay />);
    const box = card();
    expect(box.classList.contains('w-[260px]')).toBe(true);
    expect(box.classList.contains('rounded-[20px]')).toBe(true);
    expect(box.classList.contains('p-8')).toBe(true);
    expect(box.classList.contains('gap-4')).toBe(true);
    expect(box.classList.contains('bg-white')).toBe(true);
  });

  it('writes the second line in normal weight, 13px on a 20px line, in grey', () => {
    render(<CompletingOverlay />);
    const sub = screen.getByText('Payment received. Finalising your booking.');
    expect(sub.classList.contains('text-[13px]')).toBe(true);
    expect(sub.classList.contains('leading-5')).toBe(true);
    expect(sub.classList.contains('text-slate-500')).toBe(true);
    expect(sub.classList.contains('font-semibold')).toBe(false);
  });

  it('is written in Hindi when the language is Hindi', async () => {
    await i18n.changeLanguage('hi');
    try {
      const title = i18n.t('bookings.completingTitle');
      expect(title).not.toBe('Completing checkout...');
      render(<CompletingOverlay />);
      expect(screen.getByText(title)).toBeTruthy();
      expect(screen.getByText(i18n.t('bookings.completingSub'))).toBeTruthy();
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
