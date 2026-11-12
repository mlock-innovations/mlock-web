/** The "booking confirmed" page for one booking. The id is written safely so it can never change another part of the address. */
export function confirmedHref(bookingId: string): string {
  return `/booking/confirmed?bookingId=${encodeURIComponent(bookingId)}`;
}
