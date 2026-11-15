// Money rules the web app shares with the phone app and the server. Amounts are whole numbers of paise.

/** Smallest wallet top-up the server accepts (Rs. 50). */
export const MIN_TOPUP_PAISE = 5_000;

/** The wallet can never hold more than this (Rs. 2,000). */
export const MAX_WALLET_PAISE = 200_000;

/** Storing a phone needs at least this much in the wallet, on top of the booking amount if paid by wallet (Rs. 100). */
export const PHONE_MIN_BALANCE_PAISE = 10_000;

/** How long to wait before each repeat of a booking request that got no clear answer. */
export const BOOKING_RETRY_DELAYS_MS: readonly number[] = [1500, 1500, 2000, 2500];

/** After Razorpay says "paid", the server's webhook credits the account a few seconds later. We check this often... */
export const VERIFY_POLL_MS = 2_000;

/** ...and this many times, about 30 seconds in all, before saying it may take a minute. */
export const VERIFY_MAX_ATTEMPTS = 15;
