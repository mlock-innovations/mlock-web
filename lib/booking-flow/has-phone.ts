/**
 * Whether a phone is going in the locker, as the previous step wrote it in the address: exactly "true" or
 * "false". Anything else is unknown (null) and the page says the link is incomplete. A missing value is never
 * read as "no phone", because that would skip the wallet and PIN rules that protect a stored phone.
 */
export function readHasPhone(get: (key: string) => string | null): boolean | null {
  const value = get('hasPhone');
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}
