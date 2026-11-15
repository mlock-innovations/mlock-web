import { plainText } from '@/lib/i18n/localized-text';
import type { LocalizedText } from '@/lib/i18n/localized-text';
import { formatPaise } from '../format-paise';
import type { DetailRow } from './view-types';

/** The first few characters of an id in capitals, which is how the phone app shows an id. */
export function shortId(id: string, length: number): string {
  return id.slice(0, length).toUpperCase();
}

/** "credit_topup" becomes "Credit Topup". Used for codes that have no translated name. */
export function titleCase(code: string): string {
  return code
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** An amount with its direction: +₹50 for money in, -₹50 for money out. */
export function signedAmount(direction: 'in' | 'out', paise: number): string {
  return `${direction === 'in' ? '+' : '-'}${formatPaise(paise)}`;
}

/** A row whose value is words, with an optional line of explanation under it. */
export function textRow(id: string, label: LocalizedText, text: LocalizedText, note?: LocalizedText): DetailRow {
  const value = { kind: 'text', text } as const;
  return note === undefined ? { id, label, value } : { id, label, value, note };
}

/** A row whose value is a piece of text that is shown exactly as it is. */
export function plainRow(id: string, label: LocalizedText, text: string): DetailRow {
  return textRow(id, label, plainText(text));
}

/** A row whose value is a date or time, which the screen writes in the person's language. */
export function dateRow(id: string, label: LocalizedText, iso: string, style: 'longDate' | 'time' | 'dateTime'): DetailRow {
  return { id, label, value: { kind: 'date', iso, style } };
}

/** A status row: words, a line of explanation, and whether it is good news (green tick) or not (red cross). */
export function statusRow(
  id: string,
  label: LocalizedText,
  text: LocalizedText,
  note: LocalizedText,
  state: 'ok' | 'failed',
): DetailRow {
  return { id, label, value: { kind: 'text', text }, note, state };
}
