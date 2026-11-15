import { describe, expect, it } from 'vitest';
import { unreadBadgeText } from '@/lib/notifications/badge';

describe('unreadBadgeText', () => {
  it('shows nothing when there is nothing unread or the count is not known', () => {
    expect(unreadBadgeText(undefined)).toBeNull();
    expect(unreadBadgeText(0)).toBeNull();
  });

  it('shows the number from 1 to 9', () => {
    expect(unreadBadgeText(1)).toBe('1');
    expect(unreadBadgeText(9)).toBe('9');
  });

  it('shows 9+ above nine, however many there are', () => {
    expect(unreadBadgeText(10)).toBe('9+');
    expect(unreadBadgeText(250)).toBe('9+');
  });

  it('shows nothing for a count that makes no sense', () => {
    expect(unreadBadgeText(-3)).toBeNull();
    expect(unreadBadgeText(Number.NaN)).toBeNull();
  });
});
