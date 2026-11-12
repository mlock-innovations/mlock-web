import { vi } from 'vitest';
import type { Api, RequestOptions } from '@/lib/create-api';
import type { BookingRequest } from '@/lib/money-flow/booking-types';

export type PostFn = (path: string, body: unknown, token?: string, options?: RequestOptions) => Promise<unknown>;
export type GetFn = (path: string, token?: string) => Promise<unknown>;

/** A pretend API client whose answers each test decides. */
export function fakeApi() {
  const post = vi.fn<PostFn>();
  const get = vi.fn<GetFn>();
  const api = { post, get } as unknown as Pick<Api, 'get' | 'post'>;
  return { api, post, get };
}

/** What the server answers to a successful POST /api/v1/bookings. */
export function createdResponse(
  overrides: { status?: string; razorpayOrderId?: string | null; totalPaise?: number; id?: string } = {},
) {
  return {
    success: true,
    data: {
      booking: { id: overrides.id ?? 'b1', invoice_number: 'INV-1', status: overrides.status ?? 'active' },
      razorpayOrderId: overrides.razorpayOrderId ?? null,
      priceBreakdown: { total_paise: overrides.totalPaise ?? 2000 },
    },
  };
}

export const baseRequest: BookingRequest = {
  lockerId: 'locker-1',
  stationId: 'station-1',
  durationMinutes: 60,
  paymentMethod: 'wallet',
  couponCode: null,
  hasPhone: false,
};

export const noSleep = async (): Promise<void> => undefined;
