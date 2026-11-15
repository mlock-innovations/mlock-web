/** The cache names for money data. They match the phone app, so every screen shares one copy. */
export const MONEY_QUERY_KEYS = {
  walletBalance: ['wallet-balance'],
  walletTransactions: ['wallet-transactions'],
  razorpayPayments: ['razorpay-payments'],
  duesHistory: ['booking-dues-history'],
  dues: ['booking-dues'],
} as const;

/** The one thing refreshMoneyQueries needs from the query client, so tests can pass a fake. */
export interface QueryInvalidator {
  invalidateQueries(filters: { queryKey: readonly unknown[] }): Promise<unknown>;
}

/** Marks all money data as old, so every screen loads fresh numbers after money has moved. */
export async function refreshMoneyQueries(client: QueryInvalidator): Promise<void> {
  await Promise.all(
    Object.values(MONEY_QUERY_KEYS).map((queryKey) => client.invalidateQueries({ queryKey })),
  );
}
