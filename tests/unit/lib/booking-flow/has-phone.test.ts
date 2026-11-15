import { describe, expect, it } from 'vitest';
import { readHasPhone } from '@/lib/booking-flow/has-phone';

const from = (value: string | null) => (key: string): string | null => (key === 'hasPhone' ? value : null);

describe('readHasPhone', () => {
  it('reads "true" and "false"', () => {
    expect(readHasPhone(from('true'))).toBe(true);
    expect(readHasPhone(from('false'))).toBe(false);
  });
  it('is unknown (null) when it is missing or says anything else, so a phone is never assumed away', () => {
    for (const value of [null, '', 'TRUE', 'True', '1', 'yes', ' true', 'true ', 'undefined']) {
      expect(readHasPhone(from(value))).toBeNull();
    }
  });
});
