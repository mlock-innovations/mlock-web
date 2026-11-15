import {
  invalidResponse,
  isRecord,
  readRequiredPaise,
  readText,
  readWholeNumber,
} from '../read-helpers';
import type { PriceEstimate } from './types';

/** Reads a price answer. A price that is not a whole number of paise is refused, never shown. */
export function parsePriceEstimate(data: unknown): PriceEstimate {
  const root = isRecord(data) ? data : null;
  if (root === null) throw invalidResponse();
  const coupon = root['coupon_code'];
  return {
    lockerSize: readText(root['locker_size']),
    durationMinutes: readWholeNumber(root['duration_minutes'], 1),
    baseAmountPaise: readRequiredPaise(root['base_amount_paise']),
    couponDiscountPaise: readRequiredPaise(root['coupon_discount_paise']),
    couponCode: typeof coupon === 'string' && coupon !== '' ? coupon : null,
    totalPaise: readRequiredPaise(root['total_paise']),
  };
}
