import { useQuery } from '@tanstack/react-query';
import {
  remainingSecondsAt,
  summariseActiveBooking,
  type ActiveBookingResponse,
  type ActiveBookingSummary,
} from '@/lib/active-booking';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { useNow } from '@/lib/use-now';
import { useAuth } from '@/lib/useAuth';

// A different key from the bookings page's own ['active-booking'] query, on purpose: that page keeps a
// booking that is still pending payment and this banner does not. Refreshing ['active-booking'] still
// refreshes this one too, because React Query matches keys by their start.
export const ACTIVE_BOOKING_BANNER_KEY = ['active-booking', 'banner'] as const;

const REFRESH_EVERY_MS = 30_000;

interface UseActiveBooking {
  booking: ActiveBookingSummary | null;
  /** Seconds left, counting down every second. Null when there is no active booking. */
  remainingSeconds: number | null;
  isLoading: boolean;
}

export function useActiveBooking(enabled = true): UseActiveBooking {
  const { token, ready } = useAuth();

  const query = useQuery({
    queryKey: ACTIVE_BOOKING_BANNER_KEY,
    queryFn: async (): Promise<ActiveBookingSummary | null> => {
      if (!token) return null;
      try {
        const response = await api.get<{ data: ActiveBookingResponse | null }>('/api/v1/bookings/active', token);
        return summariseActiveBooking(response.data, Date.now());
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: enabled && ready && Boolean(token),
    refetchInterval: REFRESH_EVERY_MS,
    staleTime: 0,
  });

  const booking = query.data ?? null;
  const now = useNow(booking !== null);

  return {
    booking,
    remainingSeconds: booking ? remainingSecondsAt(booking, now) : null,
    isLoading: query.isLoading,
  };
}
