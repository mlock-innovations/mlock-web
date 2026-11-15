import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { STATION_QUERY_KEYS } from '@/lib/stations/query-keys';

describe('STATION_QUERY_KEYS', () => {
  it('names each station question under its own "parsed" key', () => {
    expect(STATION_QUERY_KEYS.detail('s-1')).toEqual(['station-detail', 'parsed', 's-1']);
    expect(STATION_QUERY_KEYS.availability('s-1')).toEqual(['station-availability', 'parsed', 's-1']);
    expect(STATION_QUERY_KEYS.lockers('s-1')).toEqual(['lockers', 'parsed', 's-1']);
  });

  it('can never be the same cache entry as the older pages that keep the server answer as it arrived', () => {
    const client = new QueryClient();
    client.setQueryData(['station-detail', 's-1'], { address_line1: 'raw' });
    client.setQueryData(['station-availability', 's-1'], { raw: true });
    client.setQueryData(['lockers', 's-1'], { raw: true });
    expect(client.getQueryData(STATION_QUERY_KEYS.detail('s-1'))).toBeUndefined();
    expect(client.getQueryData(STATION_QUERY_KEYS.availability('s-1'))).toBeUndefined();
    expect(client.getQueryData(STATION_QUERY_KEYS.lockers('s-1'))).toBeUndefined();
  });

  it('is still reached when something refreshes every station-detail entry at once', () => {
    const client = new QueryClient();
    client.setQueryData(STATION_QUERY_KEYS.detail('s-1'), { id: 's-1' });
    void client.invalidateQueries({ queryKey: ['station-detail'] });
    expect(client.getQueryState(STATION_QUERY_KEYS.detail('s-1'))?.isInvalidated).toBe(true);
  });

  it('keeps the two account checks under their own names', () => {
    expect(STATION_QUERY_KEYS.activeBookingCheck).toEqual(['gate-active-booking']);
    expect(STATION_QUERY_KEYS.pendingDueCheck).toEqual(['gate-pending-due']);
  });
});
