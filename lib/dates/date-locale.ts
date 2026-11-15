/** The languages dates are written in: Hindi when the app is in Hindi, Indian English otherwise. */
export type DateLocale = 'hi-IN' | 'en-IN';

export function dateLocale(language: string): DateLocale {
  return language.startsWith('hi') ? 'hi-IN' : 'en-IN';
}
