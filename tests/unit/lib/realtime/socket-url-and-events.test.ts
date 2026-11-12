import { describe, expect, it } from 'vitest';
import { isUnlockFailure } from '@/lib/realtime/events';
import { buildSocketUrl } from '@/lib/realtime/socket-url';

describe('buildSocketUrl', () => {
  it.each([
    ['http://localhost:4000', 'ws://localhost:4000/ws'],
    ['https://api.example.com', 'wss://api.example.com/ws'],
    ['https://api.example.com/', 'wss://api.example.com/ws'],
    ['https://api.example.com///', 'wss://api.example.com/ws'],
  ])('turns %s into %s', (api, expected) => {
    expect(buildSocketUrl(api)).toBe(expected);
  });
});

describe('isUnlockFailure', () => {
  it('is true when the station could not open the door', () => {
    expect(isUnlockFailure({ kind: 'booking_changed', bookingId: 'b', reason: 'unlock_failed' })).toBe(true);
    expect(isUnlockFailure({ kind: 'booking_changed', bookingId: 'b', reason: 'force_unlock_failed' })).toBe(true);
  });

  it('is false for every other change', () => {
    expect(isUnlockFailure({ kind: 'booking_changed', bookingId: 'b', reason: 'door_opened' })).toBe(false);
    expect(isUnlockFailure({ kind: 'booking_changed', bookingId: 'b' })).toBe(false);
    expect(isUnlockFailure({ kind: 'door_changed', bookingId: 'b' })).toBe(false);
  });
});
