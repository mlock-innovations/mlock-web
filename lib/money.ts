// Single source of truth for displaying money (same rules as the phone app).
//
// All monetary values move through the system as whole numbers of paise. These functions are the only
// place they become text for display. Decimals are shown only when the amount really has them, so a
// price of 2000 paise reads "₹20", never "₹20.00", while 2050 paise reads "₹20.50" and is never rounded.
export function formatPaise(paise: number): string {
  const safe = Number.isFinite(paise) ? paise : 0;
  const rupees = safe / 100;
  const hasFraction = safe % 100 !== 0;
  return `₹${rupees.toFixed(hasFraction ? 2 : 0)}`;
}

/** The same value without the currency symbol, for inputs and for joining into longer text. */
export function paiseToRupeeString(paise: number): string {
  const safe = Number.isFinite(paise) ? paise : 0;
  const hasFraction = safe % 100 !== 0;
  return (safe / 100).toFixed(hasFraction ? 2 : 0);
}
