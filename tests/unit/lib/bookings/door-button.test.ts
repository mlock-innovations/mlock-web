import { describe, expect, it } from 'vitest';
import { doorButton } from '@/lib/bookings/door-button';

type Door = 'open' | 'closed';
const state = (doorStatus: Door, doorEverOpened: boolean, checkoutRequestedAt: string | null = null) => ({
  doorStatus,
  doorEverOpened,
  checkoutRequestedAt,
});

describe('doorButton: exactly one of four states, decided only by what the server says', () => {
  it('offers Open Door when the door has never been opened', () => {
    expect(doorButton(state('closed', false))).toEqual({ kind: 'open-door' });
  });

  it('shows the "door is open" card while the door is open, with no button', () => {
    expect(doorButton(state('open', true))).toEqual({ kind: 'door-open' });
  });

  it('offers Check Out once the door was opened and is closed again', () => {
    expect(doorButton(state('closed', true))).toEqual({ kind: 'check-out' });
  });

  it('after checkout was asked for, offers Open Door only while the door is closed', () => {
    const at = '2026-11-03T10:30:00.000Z';
    expect(doorButton(state('closed', true, at))).toEqual({ kind: 'checkout-in-progress', canOpenDoor: true });
    expect(doorButton(state('open', true, at))).toEqual({ kind: 'checkout-in-progress', canOpenDoor: false });
  });

  it('after checkout was asked for, never offers Check Out again, whatever the door history says', () => {
    const at = '2026-11-03T10:30:00.000Z';
    expect(doorButton(state('closed', false, at)).kind).toBe('checkout-in-progress');
    expect(doorButton(state('open', false, at)).kind).toBe('checkout-in-progress');
  });

  it('treats a door that is open but "never opened" as Open Door, as the phone app does', () => {
    expect(doorButton(state('open', false))).toEqual({ kind: 'open-door' });
  });
});
