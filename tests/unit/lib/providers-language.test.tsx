import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/lib/i18n';
import { Providers } from '@/lib/providers';

vi.mock('@/lib/auth/firebase-sign-out', () => ({ signOutOfFirebase: vi.fn(() => Promise.resolve()) }));

afterEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('en');
  document.documentElement.lang = '';
});

describe('Providers: the saved language', () => {
  it('starts the app in the language this device saved', async () => {
    localStorage.setItem('mlock_language', 'hi');
    render(
      <Providers>
        <p>page</p>
      </Providers>,
    );
    await waitFor(() => expect(i18n.language).toBe('hi'));
    expect(document.documentElement.lang).toBe('hi');
  });

  it('starts in English, and says so to the page, when nothing is saved', async () => {
    render(
      <Providers>
        <p>page</p>
      </Providers>,
    );
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    expect(i18n.language).toBe('en');
  });
});
