import { describe, expect, it } from 'vitest';
import { chargeReasonKey } from '@/lib/money-flow/labels/charge-reason';

describe('chargeReasonKey', () => {
  it.each([
    ['overtime_shortfall', 'dues.reason.overtime_shortfall'],
    ['door_open_extra', 'dues.reason.door_open_extra'],
    ['something_new', 'dues.reason.other'],
    ['', 'dues.reason.other'],
  ])('%j is named by %j', (reason, key) => {
    expect(chargeReasonKey(reason)).toBe(key);
  });
});
