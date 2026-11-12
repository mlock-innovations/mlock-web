import { invalidResponse, isRecord, readNullableText, readText } from '../read-helpers';
import { parseTransaction } from '../history/parse-transactions-page';
import type { WalletTransactionDetail } from './types';

/**
 * Reads the answer for one wallet transaction. The shared rules decide what counts as readable (a wrong amount
 * or a missing id or date refuses the whole answer), so this page can never disagree with the list.
 */
export function parseWalletTransactionDetail(data: unknown): WalletTransactionDetail {
  const root = isRecord(data) ? data : null;
  const raw = root?.['transaction'];
  if (!isRecord(raw)) throw invalidResponse();
  return {
    ...parseTransaction(raw),
    walletId: readText(raw['wallet_id']),
    referenceId: readNullableText(raw['reference_id']),
  };
}
