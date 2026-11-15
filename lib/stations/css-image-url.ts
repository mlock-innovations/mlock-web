/**
 * A photo address made safe to put in CSS as `url("...")`. Only http and https addresses are accepted, and the
 * address is rewritten by the browser's own URL parser, which turns quotes, spaces and backslashes into
 * harmless %-codes, so the address can never close the url("...") early and add its own CSS.
 */
export function cssImageUrl(address: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(address);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  return `url("${parsed.href}")`;
}
