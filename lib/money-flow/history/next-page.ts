import type { TransactionsPage } from './types';

/** The page number to load after this one, or undefined when this was the last page. */
export function nextTransactionsPage(last: Pick<TransactionsPage, 'total' | 'limit' | 'page'>): number | undefined {
  const totalPages = Math.ceil(last.total / last.limit);
  return last.page < totalPages ? last.page + 1 : undefined;
}
