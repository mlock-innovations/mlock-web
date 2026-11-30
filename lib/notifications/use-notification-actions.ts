'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Api } from '@/lib/create-api';
import { markAllNotificationsRead, markNotificationRead } from './api';
import { NOTIFICATIONS_QUERY_KEY, UNREAD_COUNT_QUERY_KEY } from './query-keys';

export interface NotificationActionsDeps {
  readonly api: Pick<Api, 'post'>;
  readonly token: string;
}

export interface NotificationActions {
  /** Marks one notification as read. Never throws; a failure leaves it unread. */
  markRead: (id: string) => Promise<void>;
  /** Marks every notification as read. Never throws. */
  markAllRead: () => Promise<void>;
  /** True while "Mark all read" is running. */
  markingAll: boolean;
}

export function useNotificationActions(deps: NotificationActionsDeps): NotificationActions {
  const client = useQueryClient();
  const depsRef = useRef(deps);
  const mountedRef = useRef(true);
  const busyIdsRef = useRef<Set<string>>(new Set());
  const markingAllRef = useRef(false);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    depsRef.current = deps;
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // After any attempt, success or not, re-read the inbox and the badge so the screen shows the truth.
  const refresh = useCallback(async (): Promise<void> => {
    try {
      await Promise.all([
        client.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY }),
        client.invalidateQueries({ queryKey: UNREAD_COUNT_QUERY_KEY }),
      ]);
    } catch {
      // A failed refresh only means the next automatic refresh shows the change.
    }
  }, [client]);

  const markRead = useCallback(
    async (id: string): Promise<void> => {
      if (busyIdsRef.current.has(id)) return;
      busyIdsRef.current.add(id);
      try {
        const { api, token } = depsRef.current;
        await markNotificationRead(api, token, id);
      } catch {
        // Stays unread; tapping again retries.
      } finally {
        busyIdsRef.current.delete(id);
      }
      await refresh();
    },
    [refresh],
  );

  const markAllRead = useCallback(async (): Promise<void> => {
    if (markingAllRef.current) return;
    markingAllRef.current = true;
    setMarkingAll(true);
    try {
      const { api, token } = depsRef.current;
      await markAllNotificationsRead(api, token);
    } catch {
      // Everything stays as it was; pressing again retries.
    }
    await refresh();
    markingAllRef.current = false;
    if (mountedRef.current) setMarkingAll(false);
  }, [refresh]);

  return { markRead, markAllRead, markingAll };
}
