/**
 * An amount in paise written for a person, exactly as the phone app writes it: whole rupees stay clean (₹20),
 * and paise show only when there are some (₹20.50). It never rounds a part of a rupee away. An amount that is
 * not a real number is written as ₹0, so a bad value can never put "NaN" in front of someone.
 */
export function formatPaise(paise: number): string {
  return `₹${paiseToRupeeString(paise)}`;
}

/** The same amount without the ₹ sign, for input boxes and for joining into other text. */
export function paiseToRupeeString(paise: number): string {
  const safe = Number.isFinite(paise) ? paise : 0;
  const hasFraction = safe % 100 !== 0;
  return (safe / 100).toFixed(hasFraction ? 2 : 0);
}
