import { describe, expect, it, vi } from 'vitest';
import {
  LANGUAGE_NAMES,
  LANGUAGE_STORAGE_KEY,
  normalizeLanguage,
  otherLanguage,
  readSavedLanguage,
  saveLanguage,
} from '@/lib/i18n/language-preference';

describe('normalizeLanguage', () => {
  it('reads exactly "hi" as Hindi and "en" as English', () => {
    expect(normalizeLanguage('hi')).toBe('hi');
    expect(normalizeLanguage('en')).toBe('en');
  });

  it('reads anything else as English, like the phone', () => {
    for (const odd of [null, undefined, '', 'HI', 'hi-IN', 'fr', 'mr', 5, {}, []]) {
      expect(normalizeLanguage(odd)).toBe('en');
    }
  });
});

describe('the saved choice', () => {
  it('uses the same key as the phone app', () => {
    expect(LANGUAGE_STORAGE_KEY).toBe('mlock_language');
  });

  it('reads the saved language back', () => {
    const getItem = vi.fn().mockReturnValue('hi');
    expect(readSavedLanguage({ getItem })).toBe('hi');
    expect(getItem).toHaveBeenCalledWith('mlock_language');
  });

  it('falls back to English when nothing, or something unusable, is saved', () => {
    expect(readSavedLanguage({ getItem: () => null })).toBe('en');
    expect(readSavedLanguage({ getItem: () => 'klingon' })).toBe('en');
  });

  it('falls back to English when the browser blocks storage', () => {
    expect(
      readSavedLanguage({
        getItem: () => {
          throw new Error('blocked');
        },
      }),
    ).toBe('en');
    expect(readSavedLanguage(null)).toBe('en');
  });

  it('saves the choice', () => {
    const setItem = vi.fn();
    saveLanguage({ setItem }, 'hi');
    expect(setItem).toHaveBeenCalledWith('mlock_language', 'hi');
  });

  it('never throws when the browser blocks storage', () => {
    expect(() =>
      saveLanguage(
        {
          setItem: () => {
            throw new Error('blocked');
          },
        },
        'hi',
      ),
    ).not.toThrow();
    expect(() => saveLanguage(null, 'hi')).not.toThrow();
  });
});

describe('switching', () => {
  it('goes from English to Hindi and back', () => {
    expect(otherLanguage('en')).toBe('hi');
    expect(otherLanguage('hi')).toBe('en');
  });

  it('names each language in its own script', () => {
    expect(LANGUAGE_NAMES).toEqual({ en: 'English', hi: 'हिंदी' });
  });
});
