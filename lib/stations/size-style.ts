export interface SizeStyle {
  /** Height of one locker door in pixels. */
  readonly cellHeight: number;
  readonly bg: string;
  readonly doorBg: string;
  readonly handleColor: string;
}

const STYLES: ReadonlyMap<string, SizeStyle> = new Map<string, SizeStyle>([
  ['phone', { cellHeight: 56, bg: '#FAF5FF', doorBg: '#F3E8FF', handleColor: '#D8B4FE' }],
  ['small', { cellHeight: 72, bg: '#EFF6FF', doorBg: '#DBEAFE', handleColor: '#93C5FD' }],
  ['medium', { cellHeight: 100, bg: '#F0FDF4', doorBg: '#DCFCE7', handleColor: '#86EFAC' }],
  ['large', { cellHeight: 140, bg: '#FFF7ED', doorBg: '#FED7AA', handleColor: '#FDBA74' }],
]);

const FALLBACK: SizeStyle = { cellHeight: 100, bg: '#F0FDF4', doorBg: '#DCFCE7', handleColor: '#86EFAC' };

/** The look of a locker size, exactly as in the phone app. A size it does not know looks like Medium. */
export function sizeStyle(size: string): SizeStyle {
  return STYLES.get(size) ?? FALLBACK;
}
