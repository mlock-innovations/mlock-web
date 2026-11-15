import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/lib/i18n';
import { LanguageSetting } from '@/components/profile/LanguageSetting';

afterEach(async () => {
  cleanup();
  localStorage.clear();
  await i18n.changeLanguage('en');
  document.documentElement.lang = '';
});

describe('LanguageSetting', () => {
  it('starts in English', () => {
    render(<LanguageSetting />);
    expect(screen.getByText('English')).toBeTruthy();
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
  });

  it('switches the whole app to Hindi, remembers it, and tells the page', async () => {
    render(<LanguageSetting />);
    await act(async () => {
      fireEvent.click(screen.getByRole('switch'));
    });
    expect(i18n.language).toBe('hi');
    expect(localStorage.getItem('mlock_language')).toBe('hi');
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByText('हिंदी')).toBeTruthy();
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  it('switches back to English', async () => {
    render(<LanguageSetting />);
    await act(async () => {
      fireEvent.click(screen.getByRole('switch'));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('switch'));
    });
    expect(i18n.language).toBe('en');
    expect(localStorage.getItem('mlock_language')).toBe('en');
    expect(screen.getByText('English')).toBeTruthy();
  });
});
