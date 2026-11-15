import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/lib/i18n';
import { getBrowserStorage, useLanguage, useRestoreSavedLanguage } from '@/lib/i18n/use-language';

afterEach(async () => {
  window.localStorage.clear();
  await i18n.changeLanguage('en');
  document.documentElement.lang = '';
});

describe('getBrowserStorage', () => {
  it('gives the browser storage', () => {
    expect(getBrowserStorage()).toBe(window.localStorage);
  });

  it('gives nothing when the browser refuses access', () => {
    expect(
      getBrowserStorage(() => {
        throw new Error('blocked');
      }),
    ).toBeNull();
  });
});

describe('useLanguage', () => {
  it('starts in English', () => {
    const { result } = renderHook(() => useLanguage());
    expect(result.current.language).toBe('en');
  });

  it('switches the whole app, remembers the choice and tells the page its language', async () => {
    const { result } = renderHook(() => useLanguage());
    await act(async () => {
      await result.current.setLanguage('hi');
    });
    expect(result.current.language).toBe('hi');
    expect(i18n.language).toBe('hi');
    expect(window.localStorage.getItem('mlock_language')).toBe('hi');
    expect(document.documentElement.lang).toBe('hi');
  });

  it('switches back to English', async () => {
    const { result } = renderHook(() => useLanguage());
    await act(async () => {
      await result.current.setLanguage('hi');
    });
    await act(async () => {
      await result.current.setLanguage('en');
    });
    expect(result.current.language).toBe('en');
    expect(i18n.language).toBe('en');
    expect(window.localStorage.getItem('mlock_language')).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('useRestoreSavedLanguage', () => {
  it('applies the language saved on this device', async () => {
    window.localStorage.setItem('mlock_language', 'hi');
    const { result } = renderHook(() => {
      useRestoreSavedLanguage();
      return useLanguage();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.language).toBe('hi');
    expect(i18n.language).toBe('hi');
    expect(document.documentElement.lang).toBe('hi');
  });

  it('stays in English when nothing is saved', async () => {
    const { result } = renderHook(() => {
      useRestoreSavedLanguage();
      return useLanguage();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.language).toBe('en');
  });

  it('stays in English when what is saved is not a language', async () => {
    window.localStorage.setItem('mlock_language', 'klingon');
    const { result } = renderHook(() => {
      useRestoreSavedLanguage();
      return useLanguage();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.language).toBe('en');
  });
});
