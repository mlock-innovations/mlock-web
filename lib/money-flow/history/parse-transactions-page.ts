import {
  invalidResponse,
  isRecord,
  readNullableText,
  readRequiredPaise,
  readRequiredText,
  readText,
  readWholeNumber,
} from '../read-helpers';
import type { TransactionsPage, WalletTransaction } from './types';

export function parseTransaction(raw: unknown): WalletTransaction {
  if (!isRecord(raw)) throw invalidResponse();
  return {
    id: readRequiredText(raw['id']),
    type: readText(raw['type']),
    amountPaise: readRequiredPaise(raw['amount_paise']),
    balanceAfterPaise: readRequiredPaise(raw['balance_after_paise']),
    description: readNullableText(raw['description']),
    referenceType: readNullableText(raw['reference_type']),
    createdAt: readRequiredText(raw['created_at']),
  };
}

/**
 * Reads one page of the wallet ledger. A line with a wrong amount or no date refuses the whole page, so a
 * wrong balance is never shown; the screen shows "try again" instead.
 */
export function parseTransactionsPage(data: unknown): TransactionsPage {
  const root = isRecord(data) ? data : null;
  const transactions = root?.['transactions'];
  if (!Array.isArray(transactions)) throw invalidResponse();
  return {
    transactions: transactions.map(parseTransaction),
    total: readWholeNumber(root?.['total'], 0),
    page: readWholeNumber(root?.['page'], 1),
    limit: readWholeNumber(root?.['limit'], 1),
  };
}
