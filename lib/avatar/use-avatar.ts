'use client';

import { useCallback, useEffect, useState } from 'react';
import { readSavedAvatarIndex, saveAvatarIndex } from '@/lib/avatar/avatar-preference';
import type { AvatarStorage } from '@/lib/avatar/avatar-preference';
import { avatarPreset, resolveAvatarIndex } from '@/lib/avatar/presets';
import type { AvatarPreset } from '@/lib/avatar/presets';
import { getBrowserStorage } from '@/lib/i18n/use-language';

export interface AvatarState {
  /** Which of the ten avatars is showing. */
  readonly index: number;
  readonly preset: AvatarPreset;
  /** Shows this avatar now and remembers it on this device. */
  readonly choose: (index: number) => void;
}

/**
 * The avatar for the signed-in user: the one chosen on this device, otherwise a default picked from their id.
 * The saved choice is read after the page appears (not while it is first drawn), so the page and the browser
 * always start from the same picture. The choice is kept on this device only, like on the phone.
 */
export function useAvatar(userId: string | null | undefined, getStorage: () => AvatarStorage | null = getBrowserStorage): AvatarState {
  // Keeps the first function given, so a new one on every draw can never trigger another read.
  const [source] = useState(() => getStorage);
  const [saved, setSaved] = useState<number | null>(null);

  useEffect(() => {
    setSaved(readSavedAvatarIndex(source()));
  }, [source]);

  const choose = useCallback(
    (next: number) => {
      saveAvatarIndex(source(), next);
      setSaved(next);
    },
    [source],
  );

  // The phone uses "1" while the user is not known yet.
  const index = resolveAvatarIndex(userId ?? '1', saved);
  return { index, preset: avatarPreset(index), choose };
}
