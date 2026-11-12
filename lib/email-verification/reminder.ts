/** The two profile fields email verification cares about. A profile that has them can be passed as it is. */
export interface EmailStatus {
  readonly email?: string | null;
  readonly emailVerified?: boolean;
}

/**
 * Whether Profile should nudge the person to verify their email: there is an email, and the server
 * says it is not verified. A missing flag (or a profile still loading) shows nothing.
 */
export function shouldShowEmailReminder(profile: EmailStatus | undefined): boolean {
  return Boolean(profile?.email) && profile?.emailVerified === false;
}

/** Whether to show the small green "verified" tick beside the email. */
export function isEmailVerified(profile: EmailStatus | undefined): boolean {
  return Boolean(profile?.email) && profile?.emailVerified === true;
}
