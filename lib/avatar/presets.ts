/** Which icon an avatar uses. The page maps each name to a drawn icon, so this file stays free of any UI code. */
export type AvatarIconKey = 'rocket' | 'leaf' | 'planet' | 'flame' | 'diamond' | 'star' | 'heart' | 'fish' | 'paw' | 'flower';

export interface AvatarPreset {
  readonly key: AvatarIconKey;
  readonly bg: string;
  readonly color: string;
}

/** The same ten avatars, in the same order and colours, as the phone app. */
export const AVATAR_PRESETS: readonly AvatarPreset[] = [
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
];

/**
 * The avatar a user gets before choosing one, picked from their id.
 * This is the phone app's formula, kept exactly so the same user sees the same avatar on both.
 */
export function defaultAvatarIndex(userId: string): number {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % AVATAR_PRESETS.length;
}

/**
 * The avatar to show: the saved choice when there is a usable one, otherwise the user's default.
 * A saved number that is too big wraps around like on the phone; a negative one is brought into range;
 * anything that is not a whole number falls back to the default (the phone would crash on it).
 */
export function resolveAvatarIndex(userId: string, saved: number | null): number {
  if (saved === null || Number.isInteger(saved) === false) return defaultAvatarIndex(userId);
  const count = AVATAR_PRESETS.length;
  return ((saved % count) + count) % count;
}

const FALLBACK_PRESET: AvatarPreset = { key: 'rocket', bg: '#fef3c7', color: '#d97706' };

/** The avatar at that number. A number outside the list gives the first avatar, never nothing. */
export function avatarPreset(index: number): AvatarPreset {
  return AVATAR_PRESETS[index] ?? FALLBACK_PRESET;
}
