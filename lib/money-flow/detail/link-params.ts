import type { DetailSource } from './types';

const SOURCES: readonly DetailSource[] = ['wallet', 'razorpay', 'charge'];

// Same layout as the server accepts (8-4-4-4-12 hex). Version bits are not checked on purpose: a stricter
// check here could call a real transaction "not found" while the server would have found it.
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads the `?source=` part of a transaction link. Anything unknown gives null, and the page then searches both places. */
export function resolveSource(raw: string | null | undefined): DetailSource | null {
  return SOURCES.find((source) => source === raw) ?? null;
}

/** True when the text looks like an id, so a mangled link can be called "not found" without asking the server. */
export function isValidDetailId(id: string): boolean {
  return ID_PATTERN.test(id);
}

/** The id from the page address. The route can hand over text or a list of texts; a missing id is empty, so the page says "not found". */
export function readRouteId(value: string | readonly string[] | undefined): string {
  if (typeof value === 'string') return value;
  return value?.[0] ?? '';
}
