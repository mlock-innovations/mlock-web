/** The same name the phone app uses for the saved avatar, so the choice is stored the same way on both. */
export const AVATAR_STORAGE_KEY = 'mlock_avatar_index';

/** The two things we need from the browser's storage. */
export type AvatarStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** A saved choice is plain digits only, so a damaged value can never turn into a made-up number. */
const DIGITS_ONLY = /^[0-9]{1,6}$/;

/** The avatar number saved on this device, or null when there is none or it cannot be used. Never throws. */
export function readSavedAvatarIndex(storage: AvatarStorage | null): number | null {
  if (storage === null) return null;
  try {
    const raw = storage.getItem(AVATAR_STORAGE_KEY);
    if (raw !== null && DIGITS_ONLY.test(raw)) return Number(raw);
    return null;
  } catch {
    // Storage can be blocked (private windows, strict settings); that just means nothing is saved.
    return null;
  }
}

/** Remembers the chosen avatar on this device. A refusal from the browser is ignored, never thrown. */
export function saveAvatarIndex(storage: AvatarStorage | null, index: number): void {
  if (storage === null || Number.isSafeInteger(index) === false || index < 0) return;
  try {
    storage.setItem(AVATAR_STORAGE_KEY, String(index));
  } catch {
    // Not being able to remember the choice must never break the page.
  }
}
