'use client';

import { useLanguage } from '@/lib/i18n/use-language';
import { LanguageRow } from './LanguageRow';

/** The Language row, connected to the app's real language: what it shows and what it changes. */
export function LanguageSetting() {
  const { language, setLanguage } = useLanguage();
  return <LanguageRow language={language} onChange={setLanguage} />;
}
