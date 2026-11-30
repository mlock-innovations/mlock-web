import type { DetailSource } from './types';

/** The cache name of one transaction. The source is part of it, so a wallet row and a payment can never share a copy. */
export function transactionDetailQueryKey(id: string, source: DetailSource | null): readonly string[] {
  return ['transaction-detail', source ?? 'any', id];
}
