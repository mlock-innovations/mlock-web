import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AvatarStorage } from '@/lib/avatar/avatar-preference';
import { useAvatar } from '@/lib/avatar/use-avatar';

function makeStorage(saved: string | null): { storage: AvatarStorage; setItem: ReturnType<typeof vi.fn> } {
  const setItem = vi.fn();
  return { storage: { getItem: vi.fn().mockReturnValue(saved), setItem }, setItem };
}

describe('useAvatar', () => {
  it('uses the default avatar for the user when nothing is saved', () => {
    const { storage } = makeStorage(null);
    const { result } = renderHook(() => useAvatar('1', () => storage));
    expect(result.current.index).toBe(9);
    expect(result.current.preset.key).toBe('flower');
  });

  it('uses the avatar saved on this device', () => {
    const { storage } = makeStorage('3');
    const { result } = renderHook(() => useAvatar('1', () => storage));
    expect(result.current.index).toBe(3);
    expect(result.current.preset.key).toBe('flame');
  });

  it('uses the phone default while the user is not known yet', () => {
    const { storage } = makeStorage(null);
    const { result } = renderHook(() => useAvatar(undefined, () => storage));
    expect(result.current.index).toBe(9);
    const { result: other } = renderHook(() => useAvatar(null, () => storage));
    expect(other.current.index).toBe(9);
  });

  it('falls back to the default when the saved value is damaged', () => {
    const { storage } = makeStorage('abc');
    const { result } = renderHook(() => useAvatar('1', () => storage));
    expect(result.current.index).toBe(9);
  });

  it('works without any storage', () => {
    const { result } = renderHook(() => useAvatar('1', () => null));
    expect(result.current.index).toBe(9);
    act(() => result.current.choose(2));
    expect(result.current.index).toBe(2);
  });

  it('saves a chosen avatar and shows it straight away', () => {
    const { storage, setItem } = makeStorage(null);
    const { result } = renderHook(() => useAvatar('1', () => storage));
    act(() => result.current.choose(4));
    expect(setItem).toHaveBeenCalledWith('mlock_avatar_index', '4');
    expect(result.current.index).toBe(4);
    expect(result.current.preset.key).toBe('diamond');
  });

  it('still shows a chosen avatar for this visit when the browser refuses to save it', () => {
    const storage: AvatarStorage = {
      getItem: vi.fn().mockReturnValue(null),
      setItem: vi.fn().mockImplementation(() => {
        throw new Error('quota');
      }),
    };
    const { result } = renderHook(() => useAvatar('1', () => storage));
    act(() => result.current.choose(6));
    expect(result.current.index).toBe(6);
  });
});
