import { describe, expect, it, vi } from 'vitest';
import { AVATAR_STORAGE_KEY, readSavedAvatarIndex, saveAvatarIndex } from '@/lib/avatar/avatar-preference';

function storageWith(value: string | null) {
  return { getItem: vi.fn().mockReturnValue(value), setItem: vi.fn() };
}

describe('AVATAR_STORAGE_KEY', () => {
  it('is the same name the phone app uses', () => {
    expect(AVATAR_STORAGE_KEY).toBe('mlock_avatar_index');
  });
});

describe('readSavedAvatarIndex', () => {
  it('reads a saved avatar number', () => {
    const storage = storageWith('3');
    expect(readSavedAvatarIndex(storage)).toBe(3);
    expect(storage.getItem).toHaveBeenCalledWith('mlock_avatar_index');
    expect(readSavedAvatarIndex(storageWith('0'))).toBe(0);
    expect(readSavedAvatarIndex(storageWith('13'))).toBe(13);
  });

  it('says nothing is saved when there is no storage or nothing in it', () => {
    expect(readSavedAvatarIndex(null)).toBeNull();
    expect(readSavedAvatarIndex(storageWith(null))).toBeNull();
  });

  it.each(['', 'abc', '1.5', '-1', ' 3', '3 ', '3x', '1e3', '12345678901'])('says nothing is saved for the unusable value %j', (bad) => {
    expect(readSavedAvatarIndex(storageWith(bad))).toBeNull();
  });

  it('says nothing is saved when the browser refuses to read', () => {
    const storage = {
      getItem: vi.fn().mockImplementation(() => {
        throw new Error('blocked');
      }),
      setItem: vi.fn(),
    };
    expect(readSavedAvatarIndex(storage)).toBeNull();
  });
});

describe('saveAvatarIndex', () => {
  it('saves the number as plain digits under the shared name', () => {
    const storage = storageWith(null);
    saveAvatarIndex(storage, 7);
    expect(storage.setItem).toHaveBeenCalledWith('mlock_avatar_index', '7');
  });

  it('does nothing when there is no storage', () => {
    expect(() => saveAvatarIndex(null, 7)).not.toThrow();
  });

  it('never crashes the page when the browser refuses to save', () => {
    const storage = {
      getItem: vi.fn(),
      setItem: vi.fn().mockImplementation(() => {
        throw new Error('quota');
      }),
    };
    expect(() => saveAvatarIndex(storage, 2)).not.toThrow();
  });

  it('does not save a number that is not a non-negative whole number', () => {
    const storage = storageWith(null);
    saveAvatarIndex(storage, -1);
    saveAvatarIndex(storage, 1.5);
    saveAvatarIndex(storage, Number.NaN);
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});
