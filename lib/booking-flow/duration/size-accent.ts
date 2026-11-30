const ACCENTS: ReadonlyMap<string, string> = new Map([
  ['small', '#2563eb'],
  ['medium', '#16a34a'],
  ['large', '#c2410c'],
  ['phone', '#7c3aed'],
]);

const FALLBACK = '#0f172a';

/** The colour of a locker size on the duration and payment pages, as in the phone app. */
export function sizeAccent(size: string): string {
  return ACCENTS.get(size) ?? FALLBACK;
}
