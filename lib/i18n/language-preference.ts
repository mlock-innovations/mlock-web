import type { AppLanguage } from './index';

/** The same key the phone app saves the choice under. */
export const LANGUAGE_STORAGE_KEY = 'mlock_language';

/** Each language written in its own script, so a person can find theirs whichever language is showing. */
export const LANGUAGE_NAMES: Readonly<Record<AppLanguage, string>> = { en: 'English', hi: 'हिंदी' };

/** Only exactly "hi" means Hindi. Anything else, including a missing or damaged value, means English. */
export function normalizeLanguage(raw: unknown): AppLanguage {
  return raw === 'hi' ? 'hi' : 'en';
}

/** The language saved on this device. Browsers can block storage, so a failure just means English. */
export function readSavedLanguage(storage: Pick<Storage, 'getItem'> | null): AppLanguage {
  if (storage === null) return 'en';
  try {
    return normalizeLanguage(storage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return 'en';
  }
}

/** Remembers the choice on this device. Never throws: a blocked save only means it is not remembered. */
export function saveLanguage(storage: Pick<Storage, 'setItem'> | null, language: AppLanguage): void {
  if (storage === null) return;
  try {
    storage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Not remembered next time; the language still changes for this visit.
  }
}

/** What the switch moves to. */
export function otherLanguage(language: AppLanguage): AppLanguage {
  return language === 'hi' ? 'en' : 'hi';
}
