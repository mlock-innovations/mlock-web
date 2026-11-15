/** One notification in the inbox, as the web uses it (camelCase). The server's snake_case is read once, in parse-notifications.ts. */
export interface AppNotification {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  /** What it is about, such as "booking" or "refund"; picks the icon. Null when the server did not say. */
  readonly referenceType: string | null;
  /** When it was read; null while it is unread. */
  readonly readAt: string | null;
  readonly createdAt: string;
}

/** One page of the inbox, newest first. */
export interface NotificationsPage {
  readonly items: readonly AppNotification[];
  /** Where the next page starts, or null when this was the last page. */
  readonly nextOffset: number | null;
}
