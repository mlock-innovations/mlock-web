import type { LocalizedText } from '@/lib/i18n/localized-text';
import type { TransactionIconKey } from '../labels/transaction-labels';

/** A colour by name. The screen decides the actual shades, so this file knows nothing about styling. */
export type DetailTone = 'green' | 'blue' | 'purple' | 'cyan' | 'red' | 'orange' | 'slate';

/**
 * What one row shows on the right. A date is passed on as the server sent it, with the way to write it, because
 * only the screen knows the person's language.
 */
export type DetailValue =
  | { readonly kind: 'text'; readonly text: LocalizedText }
  | { readonly kind: 'date'; readonly iso: string; readonly style: 'longDate' | 'time' | 'dateTime' };

export interface DetailRow {
  readonly id: string;
  readonly label: LocalizedText;
  readonly value: DetailValue;
  /** A short line of explanation under the value, when the row needs one. */
  readonly note?: LocalizedText;
  /** For a status row: ok shows a green tick, failed shows a red cross. */
  readonly state?: 'ok' | 'failed';
}

export interface DetailSection {
  readonly id: string;
  readonly title: LocalizedText;
  readonly rows: readonly DetailRow[];
}

/** The big block at the top: a picture, the amount, what it was, when, and a category badge. */
export interface DetailHero {
  readonly iconKey: TransactionIconKey;
  readonly tone: DetailTone;
  /** in: money came in (shown with +). out: money went out (shown with -). */
  readonly direction: 'in' | 'out';
  readonly amountPaise: number;
  readonly label: LocalizedText;
  /** The time as the server sent it (ISO). */
  readonly iso: string;
  readonly badge: LocalizedText;
}

/** Everything the detail screen draws for one transaction. */
export interface DetailView {
  readonly hero: DetailHero;
  readonly sections: readonly DetailSection[];
}
