import { describe, expect, it } from 'vitest';
import type { LockerSelection } from '@/lib/booking-flow/selection';
import { durationHref, pinSetupHref } from '@/lib/booking-flow/routes';

const selection: LockerSelection = {
  stationId: 's-1',
  lockerId: 'l-1',
  lockerNumber: 'A1',
  lockerSize: 'small',
  lockerName: 'Small',
};

function parse(href: string): { path: string; values: Record<string, string> } {
  const [path = '', query = ''] = href.split('?');
  return { path, values: Object.fromEntries(new URLSearchParams(query)) };
}

describe('durationHref', () => {
  it('carries the whole choice and that a phone is going in', () => {
    expect(parse(durationHref(selection, true))).toEqual({ path: '/booking/duration', values: { ...selection, hasPhone: 'true' } });
  });
  it('says so when no phone is going in', () => {
    expect(parse(durationHref(selection, false)).values['hasPhone']).toBe('false');
  });
  it('never puts the opening hours in the address', () => {
    expect(durationHref(selection, false)).not.toMatch(/hours/i);
  });
});

describe('pinSetupHref', () => {
  it.each([['create'], ['change']] as const)('asks to %s the PIN and keeps the choice for afterwards', (mode) => {
    expect(parse(pinSetupHref(mode, selection))).toEqual({ path: '/booking/pin-setup', values: { ...selection, mode } });
  });
  it('has no field that names a page to go to next, so nobody can steer a person to another site', () => {
    expect(pinSetupHref('create', selection)).not.toMatch(/next|redirect|return/i);
  });
});
