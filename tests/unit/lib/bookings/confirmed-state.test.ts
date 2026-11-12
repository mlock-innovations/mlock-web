import { describe, expect, it } from 'vitest';
import {
  CONFIRM_MAX_POLLS,
  CONFIRM_POLL_MS,
  confirmedPhase,
  confirmedPollMs,
  isSettledStatus,
} from '@/lib/bookings/confirmed-state';

describe('isSettledStatus: only what the server calls active or completed counts as confirmed', () => {
  it('accepts active and completed', () => {
    expect(isSettledStatus('active')).toBe(true);
    expect(isSettledStatus('completed')).toBe(true);
  });

  it('refuses everything else, including no answer yet', () => {
    for (const status of ['pending', 'confirmed', 'cancelled', 'expired', '', 'ACTIVE']) expect(isSettledStatus(status)).toBe(false);
    expect(isSettledStatus(null)).toBe(false);
    expect(isSettledStatus(undefined)).toBe(false);
  });
});

describe('confirmedPhase: what the top of the page says', () => {
  it('is settling while the payment is not confirmed and the waiting time is not over', () => {
    expect(confirmedPhase(null, false)).toBe('settling');
    expect(confirmedPhase('pending', false)).toBe('settling');
  });

  it('is stalled, not failed, once the waiting time ran out without the booking becoming active', () => {
    expect(confirmedPhase(null, true)).toBe('stalled');
    expect(confirmedPhase('pending', true)).toBe('stalled');
  });

  it('is settled as soon as the server says active or completed, whatever the clock says', () => {
    expect(confirmedPhase('active', false)).toBe('settled');
    expect(confirmedPhase('active', true)).toBe('settled');
    expect(confirmedPhase('completed', true)).toBe('settled');
  });
});

describe('confirmedPollMs: asking again every 3 seconds, for about 90 seconds at most', () => {
  it('uses the same numbers as the phone app', () => {
    expect(CONFIRM_POLL_MS).toBe(3000);
    expect(CONFIRM_MAX_POLLS).toBe(30);
  });

  it('keeps asking while the booking is not active', () => {
    expect(confirmedPollMs(null, 0)).toBe(3000);
    expect(confirmedPollMs('pending', 12)).toBe(3000);
    expect(confirmedPollMs('pending', 29)).toBe(3000);
  });

  it('stops once the booking is active or completed', () => {
    expect(confirmedPollMs('active', 0)).toBe(false);
    expect(confirmedPollMs('completed', 3)).toBe(false);
  });

  it('stops after 30 answers, so a webhook that never arrives cannot keep the page asking forever', () => {
    expect(confirmedPollMs('pending', 30)).toBe(false);
    expect(confirmedPollMs(null, 99)).toBe(false);
  });
});
