import { dateLocale } from './date-locale';
import type { DayText } from './day-label';

/** Where each heading's words live in the text dictionary. */
export const DAY_TEXT_KEYS = {
  today: 'dates.today',
  yesterday: 'dates.yesterday',
  lastWeek: 'dates.lastWeek',
  earlierThisMonth: 'dates.earlierThisMonth',
  lastMonth: 'dates.lastMonth',
  earlier: 'dates.earlier',
} as const;

/**
 * The words for the day headings in the person's language, and the language dates are written in. In English
 * it is exactly the words the headings always had. `translate` looks up a dictionary text.
 */
export function buildDayText(translate: (key: string) => string, language: string): DayText {
  return {
    today: translate(DAY_TEXT_KEYS.today),
    yesterday: translate(DAY_TEXT_KEYS.yesterday),
    lastWeek: translate(DAY_TEXT_KEYS.lastWeek),
    earlierThisMonth: translate(DAY_TEXT_KEYS.earlierThisMonth),
    lastMonth: translate(DAY_TEXT_KEYS.lastMonth),
    earlier: translate(DAY_TEXT_KEYS.earlier),
    locale: dateLocale(language),
  };
}
