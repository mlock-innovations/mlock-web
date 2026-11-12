'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayText } from './day-label';
import { buildDayText } from './day-text';

/** The day-heading words in the language the app is in now. It changes when the person changes language. */
export function useDayText(): DayText {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  return useMemo(() => buildDayText((key) => t(key), language), [t, language]);
}
