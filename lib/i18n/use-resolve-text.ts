'use client';

import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveText } from './localized-text';
import type { LocalizedText } from './localized-text';

/** Turns words from the lib code (LocalizedText) into a string in the language the app is in now. */
export function useResolveText(): (text: LocalizedText) => string {
  const { t } = useTranslation();
  return useCallback((text: LocalizedText) => resolveText(text, (key, values) => t(key, values)), [t]);
}
