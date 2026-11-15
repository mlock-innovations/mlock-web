import { MONEY_QUERY_KEYS } from '../query-keys';

/**
 * Where the charges list is kept once it has been read into its checked form. It sits under the plain
 * "booking-dues-history" name (the phone app's name for the raw answer) but is a different entry, so the two
 * shapes can never be mixed up. "Refresh all money data" still reaches it, because it refreshes everything
 * under that name.
 */
export const DUES_HISTORY_QUERY_KEY = [...MONEY_QUERY_KEYS.duesHistory, 'parsed'] as const;
