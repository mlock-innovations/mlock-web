import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';

const KEYS = [
  'confirming',
  'confirmingMsg',
  'stillProcessing',
  'stillProcessingMsg',
  'success',
  'bookingActive',
  'paymentRow',
  'razorpayName',
  'continue',
] as const;

function section(tree: unknown): Record<string, unknown> {
  const payment = (tree as { payment?: unknown }).payment;
  return typeof payment === 'object' && payment !== null ? (payment as Record<string, unknown>) : {};
}

describe('the Booking Confirmed page has every text in English and Hindi', () => {
  for (const key of KEYS) {
    it(`payment.${key} is written in both languages`, () => {
      const english = section(en)[key];
      const hindi = section(hi)[key];
      expect(typeof english === 'string' && english.length > 0).toBe(true);
      expect(typeof hindi === 'string' && hindi.length > 0).toBe(true);
    });
  }
});
