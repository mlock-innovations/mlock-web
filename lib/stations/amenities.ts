export type AmenityIcon = 'clock' | 'accessible' | 'covered' | 'cctv' | 'generic';

/** A Map, not a plain object, so a code such as "constructor" can never match something built into JavaScript. */
const ICONS: ReadonlyMap<string, AmenityIcon> = new Map<string, AmenityIcon>([
  ['24_hours', 'clock'],
  ['accessible', 'accessible'],
  ['covered', 'covered'],
  ['cctv', 'cctv'],
]);

/** Known amenities get their own icon. Any other code, including ones added later in the admin panel, gets a generic tick. */
export function amenityIcon(code: string): AmenityIcon {
  return ICONS.get(code) ?? 'generic';
}
