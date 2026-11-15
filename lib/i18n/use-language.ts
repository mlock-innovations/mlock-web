'use client';

import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from './index';
import { normalizeLanguage, readSavedLanguage, saveLanguage } from './language-preference';

/**
 * The browser's local storage, or null when it cannot be used. Some browsers throw just from touching it
 * (blocked site data, private windows), and on the server there is no browser at all.
 */
export function getBrowserStorage(source: () => Storage = () => window.localStorage): Storage | null {
  try {
    return source();
  } catch {
    return null;
  }
}

/** The language now showing, and a way to change it. */
export function useLanguage(): {
  readonly language: AppLanguage;
  readonly setLanguage: (language: AppLanguage) => Promise<void>;
} {
  const { i18n } = useTranslation();
  const language = normalizeLanguage(i18n.language);

  const setLanguage = useCallback(
    async (next: AppLanguage): Promise<void> => {
      await i18n.changeLanguage(next);
      saveLanguage(getBrowserStorage(), next);
      document.documentElement.lang = next;
    },
    [i18n],
  );

  return { language, setLanguage };
}

/** Once, when the app starts: switches to the language this device saved last time. */
export function useRestoreSavedLanguage(): void {
  const { i18n } = useTranslation();
  useEffect(() => {
    const saved = readSavedLanguage(getBrowserStorage());
    if (normalizeLanguage(i18n.language) !== saved) void i18n.changeLanguage(saved);
    document.documentElement.lang = saved;
  }, [i18n]);
}
