import { MAX_WALLET_PAISE, MIN_TOPUP_PAISE } from '../constants';

/** The quick-pick amounts, in rupees. Same as the phone app. */
export const TOPUP_PRESET_RUPEES = [50, 100, 200, 500] as const;

/** At most 7 digits are kept, so a very long number can never overflow into a wrong amount. */
const MAX_DIGITS = 7;

/** Keeps only the digits of what the person typed. */
export function sanitizeAmountInput(text: string): string {
  return text.replace(/[^0-9]/g, '').slice(0, MAX_DIGITS);
}

export interface AmountChoice {
  /** A quick-pick amount in rupees, or null when none is chosen. */
  readonly presetRupees: number | null;
  /** What was typed in the amount box. */
  readonly customText: string;
}

/** The chosen amount in paise, or null when nothing usable is chosen. A quick-pick wins over typed text. */
export function amountPaiseFromChoice(choice: AmountChoice): number | null {
  if (choice.presetRupees !== null) return choice.presetRupees * 100;
  const rupees = parseInt(sanitizeAmountInput(choice.customText), 10);
  if (Number.isNaN(rupees) || rupees <= 0) return null;
  return rupees * 100;
}

export interface TopupCheckInput {
  readonly amountPaise: number | null;
  /** known is false when the wallet balance could not be read; paise is then meaningless. */
  readonly balance: { readonly known: boolean; readonly paise: number };
}

export type TopupCheck =
  | { readonly ok: true; readonly amountPaise: number }
  | { readonly ok: false; readonly reason: 'enter-amount' }
  | { readonly ok: false; readonly reason: 'balance-unknown' }
  | { readonly ok: false; readonly reason: 'below-minimum'; readonly minPaise: number }
  | {
      readonly ok: false;
      readonly reason: 'above-maximum';
      readonly maxAddPaise: number;
      readonly maxAddRupees: number;
    };

/**
 * Checks a top-up amount before anything is sent: something chosen, at least 50 rupees, and the wallet
 * stays within 2,000 rupees. If the balance could not be read we say so, rather than guess how much room
 * is left.
 */
export function checkTopupAmount(input: TopupCheckInput): TopupCheck {
  const { amountPaise, balance } = input;
  if (amountPaise === null) return { ok: false, reason: 'enter-amount' };
  if (amountPaise < MIN_TOPUP_PAISE) return { ok: false, reason: 'below-minimum', minPaise: MIN_TOPUP_PAISE };
  if (!balance.known) return { ok: false, reason: 'balance-unknown' };

  const maxAddPaise = Math.max(0, MAX_WALLET_PAISE - balance.paise);
  if (amountPaise > maxAddPaise) {
    return { ok: false, reason: 'above-maximum', maxAddPaise, maxAddRupees: Math.floor(maxAddPaise / 100) };
  }
  return { ok: true, amountPaise };
}
