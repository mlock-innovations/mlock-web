import { describe, expect, it } from 'vitest';
import { PIN_STATUS_QUERY_KEY } from '@/lib/money-flow/phone-storage/query-key';

describe('PIN_STATUS_QUERY_KEY', () => {
  it('is the pin-status name plus "parsed"', () => {
    expect(PIN_STATUS_QUERY_KEY).toEqual(['pin-status', 'parsed']);
  });
});
