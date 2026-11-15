import type { Locker } from './types';

/**
 * The translator the screens already have (the `t` from `useTranslation`). It is passed in so these plain
 * functions can write in the language the person chose and still be tested on their own.
 */
export type Translate = (key: string, params?: Record<string, string | number>) => string;

/** Top to bottom: Phone locker, then Small, Medium, Large. A size we do not know goes last. */
const SIZE_ROW_ORDER: ReadonlyMap<string, number> = new Map([
  ['phone', 1],
  ['small', 2],
  ['medium', 3],
  ['large', 4],
]);
const SIZE_LABEL_KEYS: ReadonlyMap<string, string> = new Map([
  ['phone', 'lockerSize.phone'],
  ['small', 'lockerSize.small'],
  ['medium', 'lockerSize.medium'],
  ['large', 'lockerSize.large'],
]);
const UNKNOWN_SIZE_ORDER = 99;

export interface CabinetRow {
  readonly size: string;
  readonly label: string;
  readonly lockers: readonly Locker[];
}

/** The name of a size in the person's language. A size we do not know is shown as the server named it. */
export function sizeLabel(size: string, t: Translate): string {
  const key = SIZE_LABEL_KEYS.get(size);
  if (key === undefined) return size === '' ? t('lockerSize.fallback') : size.charAt(0).toUpperCase() + size.slice(1);
  return t(key);
}

/**
 * Lays the lockers out as the phone app does: one row per size, rows in the fixed order above, and inside a row
 * by column, then row, then locker number.
 */
export function buildCabinet(lockers: readonly Locker[], t: Translate): CabinetRow[] {
  const groups = new Map<string, Locker[]>();
  for (const locker of lockers) {
    const group = groups.get(locker.size);
    if (group) group.push(locker);
    else groups.set(locker.size, [locker]);
  }
  const order = (size: string): number => SIZE_ROW_ORDER.get(size) ?? UNKNOWN_SIZE_ORDER;
  return [...groups.entries()]
    .sort(([a], [b]) => order(a) - order(b))
    .map(([size, group]) => ({
      size,
      label: sizeLabel(size, t),
      lockers: [...group].sort(
        (a, b) =>
          a.columnPosition - b.columnPosition ||
          a.rowPosition - b.rowPosition ||
          a.lockerNumber.localeCompare(b.lockerNumber),
      ),
    }));
}

export function availableLockerCount(lockers: readonly Locker[]): number {
  return lockers.filter((locker) => locker.status === 'available').length;
}

export interface LockerCellView {
  /** What the locker shows, in the person's language: the same words as the legend above the wall. */
  readonly label: string;
  readonly tone: 'free' | 'unavailable' | 'maintenance';
  readonly selectable: boolean;
  /** The cross over a locker that is simply not available (not for one under maintenance). */
  readonly showCross: boolean;
}

/** What one locker shows. Nothing here says who is using a locker, or that anyone is. */
export function lockerCellView(locker: Locker, t: Translate): LockerCellView {
  if (locker.status === 'available') return { label: t('lockerPicker.legendFree'), tone: 'free', selectable: true, showCross: false };
  if (locker.status === 'maintenance') {
    return { label: t('lockerPicker.legendMaintenance'), tone: 'maintenance', selectable: false, showCross: false };
  }
  return { label: t('lockerPicker.legendNotAvailable'), tone: 'unavailable', selectable: false, showCross: true };
}

/** Tapping a free locker selects it, tapping it again clears it, tapping anything else does nothing. */
export function toggleLockerSelection(
  selectedId: string | null,
  tapped: Locker,
): string | null {
  if (tapped.status === 'available') return selectedId === tapped.id ? null : tapped.id;
  return selectedId;
}

/**
 * The layout refreshes every 15 seconds. If the locker a person picked has since been taken (or went under
 * maintenance, or vanished), the choice is cleared instead of letting them carry on with a locker that is gone.
 */
export function reconcileSelection(selectedId: string | null, lockers: readonly Locker[]): string | null {
  if (selectedId === null) return null;
  const current = lockers.find((locker) => locker.id === selectedId);
  if (current === undefined) return null;
  return current.status === 'available' ? selectedId : null;
}

export interface SizeDetail {
  readonly size: string;
  readonly label: string;
  /** For example "30 × 40 × 50 cm · Max 10 kg" (in the person's language), or null when the server gave no dimensions. */
  readonly dimensions: string | null;
}

const DETAIL_ORDER = ['phone', 'small', 'medium', 'large'] as const;

/** The "Know more about locker sizes" list: one line per size that exists at this station, in a fixed order. */
export function sizeDetails(lockers: readonly Locker[], t: Translate): SizeDetail[] {
  const details: SizeDetail[] = [];
  for (const size of DETAIL_ORDER) {
    const sample = lockers.find((locker) => locker.size === size);
    if (sample === undefined) continue;
    const { heightCm, widthCm, depthCm, maxWeightKg } = sample;
    const dimensions =
      heightCm === null || widthCm === null || depthCm === null || maxWeightKg === null
        ? null
        : t('lockerPicker.dimensions', { height: heightCm, width: widthCm, depth: depthCm, weight: maxWeightKg });
    details.push({ size, label: sizeLabel(size, t), dimensions });
  }
  return details;
}
