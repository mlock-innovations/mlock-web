import { describe, expect, it } from 'vitest';
import { AVATAR_PRESETS, avatarPreset, defaultAvatarIndex, resolveAvatarIndex } from '@/lib/avatar/presets';

describe('AVATAR_PRESETS', () => {
  it('has the same ten avatars, in the same order and colours, as the phone', () => {
    expect(AVATAR_PRESETS).toEqual([
      { key: 'rocket', bg: '#fef3c7', color: '#d97706' },
      { key: 'leaf', bg: '#d1fae5', color: '#059669' },
      { key: 'planet', bg: '#ede9fe', color: '#7c3aed' },
      { key: 'flame', bg: '#fee2e2', color: '#dc2626' },
      { key: 'diamond', bg: '#dbeafe', color: '#2563eb' },
      { key: 'star', bg: '#fce7f3', color: '#db2777' },
      { key: 'heart', bg: '#fff1f2', color: '#e11d48' },
      { key: 'fish', bg: '#cffafe', color: '#0891b2' },
      { key: 'paw', bg: '#fef9c3', color: '#ca8a04' },
      { key: 'flower', bg: '#f0fdf4', color: '#16a34a' },
    ]);
  });
});

describe('defaultAvatarIndex', () => {
  it('follows the phone formula for short ids worked out by hand', () => {
    expect(defaultAvatarIndex('')).toBe(0);
    expect(defaultAvatarIndex('1')).toBe(9);
    expect(defaultAvatarIndex('12')).toBe(9);
    expect(defaultAvatarIndex('ab')).toBe(5);
  });

  it('always gives the same avatar for the same id', () => {
    const id = '3f2504e0-4f89-11d3-9a0c-0305e82c3301';
    expect(defaultAvatarIndex(id)).toBe(defaultAvatarIndex(id));
  });

  it('always stays inside the ten avatars, even for long ids where the hash wraps around', () => {
    for (const id of ['3f2504e0-4f89-11d3-9a0c-0305e82c3301', 'x'.repeat(500), 'ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ', '😀😀😀😀😀😀😀😀😀😀😀😀']) {
      const index = defaultAvatarIndex(id);
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(AVATAR_PRESETS.length);
    }
  });
});

describe('resolveAvatarIndex', () => {
  it('uses the default for the user when nothing is saved', () => {
    expect(resolveAvatarIndex('1', null)).toBe(9);
  });

  it('uses the saved avatar when there is one', () => {
    expect(resolveAvatarIndex('1', 3)).toBe(3);
    expect(resolveAvatarIndex('1', 0)).toBe(0);
  });

  it('wraps a saved number that is too big, like the phone does', () => {
    expect(resolveAvatarIndex('1', 13)).toBe(3);
  });

  it('turns a negative saved number into a valid avatar instead of nothing', () => {
    expect(resolveAvatarIndex('1', -1)).toBe(9);
  });

  it.each([Number.NaN, 1.5, Number.POSITIVE_INFINITY])('falls back to the default for an unusable saved value (%s)', (bad) => {
    expect(resolveAvatarIndex('1', bad)).toBe(9);
  });
});

describe('avatarPreset', () => {
  it('gives the avatar at that number', () => {
    expect(avatarPreset(0)).toEqual(AVATAR_PRESETS[0]);
    expect(avatarPreset(9).key).toBe('flower');
  });

  it('never gives nothing, even for a number outside the list', () => {
    expect(avatarPreset(10).key).toBe('rocket');
    expect(avatarPreset(-1).key).toBe('rocket');
    expect(avatarPreset(Number.NaN).key).toBe('rocket');
  });
});
