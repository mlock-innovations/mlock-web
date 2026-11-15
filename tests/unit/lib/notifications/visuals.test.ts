import { describe, expect, it } from 'vitest';
import { notificationVisual } from '@/lib/notifications/visuals';

describe('notificationVisual', () => {
  it.each([
    ['booking', 'booking', '#16a34a', '#f0fdf4'],
    ['booking_due', 'charge', '#dc2626', '#fef2f2'],
    ['wallet_topup', 'wallet', '#2563eb', '#eff6ff'],
    ['refund', 'refund', '#d97706', '#fffbeb'],
  ])('gives %s the %s icon with its own colours, as in the phone app', (type, icon, color, bg) => {
    expect(notificationVisual(type)).toEqual({ icon, color, bg });
  });

  it('gives a neutral bell to a type it does not know, and to no type at all', () => {
    const neutral = { icon: 'bell', color: '#64748b', bg: '#f8fafc' };
    expect(notificationVisual('something_new')).toEqual(neutral);
    expect(notificationVisual(null)).toEqual(neutral);
    expect(notificationVisual('')).toEqual(neutral);
  });
});
