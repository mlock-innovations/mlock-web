import { describe, expect, it } from 'vitest';
import { phoneStorageHref } from '@/lib/stations/booking-route';

const locker = { id: 'l-1', lockerNumber: 'A1', size: 'small', displayName: 'Small' };

describe('phoneStorageHref', () => {
  it('goes to the phone-storage page with the whole choice', () => {
    const href = phoneStorageHref('s-1', locker);
    const [path, query] = href.split('?');
    expect(path).toBe('/booking/phone-storage');
    const params = new URLSearchParams(query);
    expect(Object.fromEntries(params)).toEqual({
      stationId: 's-1',
      lockerId: 'l-1',
      lockerNumber: 'A1',
      lockerSize: 'small',
      lockerName: 'Small',
    });
  });
  it('never puts the opening hours in the address', () => {
    expect(phoneStorageHref('s-1', locker)).not.toMatch(/hours/i);
  });
  it('keeps awkward values inside their own field', () => {
    const href = phoneStorageHref('s&x=1', { ...locker, displayName: 'A&B=C #1' });
    const params = new URLSearchParams(href.split('?')[1]);
    expect(params.get('stationId')).toBe('s&x=1');
    expect(params.get('lockerName')).toBe('A&B=C #1');
    expect([...params.keys()]).toEqual(['stationId', 'lockerId', 'lockerNumber', 'lockerSize', 'lockerName']);
  });
});
