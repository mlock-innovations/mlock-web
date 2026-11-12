/**
 * The Profile page keeps the raw signed-in user under this name.
 * Invalidating it after a successful verification refreshes every query whose key starts with it.
 */
export const PROFILE_QUERY_KEY = ['user-profile'] as const;

/** The parsed email and verified flag. It must not share a key with the raw user the Profile page stores. */
export const EMAIL_PROFILE_QUERY_KEY = ['user-profile', 'email'] as const;
