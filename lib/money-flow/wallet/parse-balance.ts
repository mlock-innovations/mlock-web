import { invalidResponse, isPaise, isRecord } from '../read-helpers';
import type { WalletBalance } from './types';

/** Reads the wallet balance answer. A balance that is not a whole number of paise is refused. */
export function parseWalletBalance(data: unknown): WalletBalance {
  const root = isRecord(data) ? data : null;
  const balance = root?.['balance_paise'];
  if (!isPaise(balance)) throw invalidResponse();
  const updatedAt = root?.['updated_at'];
  return {
    balancePaise: balance,
    isLocked: root?.['is_locked'] === true,
    updatedAt: typeof updatedAt === 'string' ? updatedAt : null,
  };
}
