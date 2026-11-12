import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseStationDetail, primaryPhoto } from '@/lib/stations/parse-station-detail';

const full = {
  id: 's-1',
  name: 'Central Mall',
  address_line1: '12 MG Road',
  address_line2: 'Near gate 3',
  area: 'Indiranagar',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560038',
  latitude: 12.97,
  longitude: 77.64,
  status: 'active',
  is_indoor: true,
  contact_phone: '+919999999999',
  operating_hours: { monday: { open: '09:00', close: '21:00' } },
  photos: [
    { id: 'p-1', url: 'https://cdn.example.com/a.jpg', is_primary: false },
    { id: 'p-2', url: 'https://cdn.example.com/b.jpg', is_primary: true },
  ],
  amenities: [{ code: 'cctv', display_name: 'CCTV' }],
};

describe('parseStationDetail', () => {
  it('reads a complete station into camelCase', () => {
    const station = parseStationDetail(full);
    expect(station).toMatchObject({
      id: 's-1',
      name: 'Central Mall',
      addressLine1: '12 MG Road',
      addressLine2: 'Near gate 3',
      area: 'Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      latitude: 12.97,
      longitude: 77.64,
      status: 'active',
      isIndoor: true,
      contactPhone: '+919999999999',
    });
    expect(station.operatingHours).toEqual(full.operating_hours);
    expect(station.photos).toHaveLength(2);
    expect(station.amenities).toEqual([{ code: 'cctv', displayName: 'CCTV' }]);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['a list', []],
  ])('refuses %s', (_label, data) => {
    expect(() => parseStationDetail(data)).toThrow(ApiError);
  });

  it.each([['a missing id', {}], ['an empty id', { id: '' }], ['a number id', { id: 5 }]])('refuses %s', (_l, data) => {
    expect(() => parseStationDetail(data)).toThrow(ApiError);
  });

  it('fills every display field with empty text when only the id is given', () => {
    expect(parseStationDetail({ id: 's-1' })).toEqual({
      id: 's-1',
      name: '',
      addressLine1: '',
      addressLine2: null,
      area: '',
      city: '',
      state: '',
      pincode: '',
      latitude: null,
      longitude: null,
      status: 'inactive',
      isIndoor: false,
      contactPhone: null,
      operatingHours: undefined,
      photos: [],
      amenities: [],
    });
  });

  it.each([['active'], ['maintenance'], ['inactive']])('keeps the known status %s', (status) => {
    expect(parseStationDetail({ id: 's', status }).status).toBe(status);
  });

  it.each([['Active'], ['open'], [''], [null], [1], [undefined]])('reads the unknown status %s as inactive', (status) => {
    expect(parseStationDetail({ id: 's', status }).status).toBe('inactive');
  });

  it('reads a numeric pincode as text', () => {
    expect(parseStationDetail({ id: 's', pincode: 560038 }).pincode).toBe('560038');
  });

  it.each([['text', 'x'], ['NaN', NaN], ['Infinity', Infinity], ['null', null]])('drops a %s map coordinate', (_l, value) => {
    const station = parseStationDetail({ id: 's', latitude: value, longitude: value });
    expect(station.latitude).toBeNull();
    expect(station.longitude).toBeNull();
  });

  it('keeps a coordinate of zero', () => {
    const station = parseStationDetail({ id: 's', latitude: 0, longitude: 0 });
    expect(station.latitude).toBe(0);
    expect(station.longitude).toBe(0);
  });

  it('is indoor only when the server says true', () => {
    expect(parseStationDetail({ id: 's', is_indoor: 'true' }).isIndoor).toBe(false);
    expect(parseStationDetail({ id: 's', is_indoor: 1 }).isIndoor).toBe(false);
  });

  describe('photos', () => {
    it('leaves out a photo with a missing or empty id or address', () => {
      const station = parseStationDetail({
        id: 's',
        photos: [{ url: 'https://a.com/x.jpg' }, { id: '', url: 'https://a.com/x.jpg' }, { id: 'p' }, { id: 'p', url: '' }],
      });
      expect(station.photos).toEqual([]);
    });

    it.each([
      ['javascript:alert(1)'],
      ['data:image/png;base64,AAA'],
      ['//cdn.example.com/a.jpg'],
      ['ftp://x.com/a.jpg'],
      ['/relative/a.jpg'],
    ])('never keeps the address %s', (url) => {
      expect(parseStationDetail({ id: 's', photos: [{ id: 'p', url }] }).photos).toEqual([]);
    });

    it.each([['http://a.com/x.jpg'], ['HTTPS://a.com/x.jpg']])('keeps the address %s', (url) => {
      expect(parseStationDetail({ id: 's', photos: [{ id: 'p', url }] }).photos).toHaveLength(1);
    });

    it('leaves out entries that are not objects and ignores a photos value that is not a list', () => {
      expect(parseStationDetail({ id: 's', photos: ['x', null, 3] }).photos).toEqual([]);
      expect(parseStationDetail({ id: 's', photos: 'x' }).photos).toEqual([]);
    });

    it('is primary only when the server says true', () => {
      const photos = parseStationDetail({
        id: 's',
        photos: [{ id: 'p', url: 'https://a.com/x.jpg', is_primary: 'true' }],
      }).photos;
      expect(photos[0]?.isPrimary).toBe(false);
    });
  });

  describe('amenities', () => {
    it('leaves out an amenity with no code and keeps one with no name', () => {
      const station = parseStationDetail({
        id: 's',
        amenities: [{ display_name: 'x' }, { code: '' }, { code: 'covered' }, 'x', null],
      });
      expect(station.amenities).toEqual([{ code: 'covered', displayName: '' }]);
    });

    it('ignores an amenities value that is not a list', () => {
      expect(parseStationDetail({ id: 's', amenities: {} }).amenities).toEqual([]);
    });
  });
});

describe('primaryPhoto', () => {
  const a = { id: 'a', url: 'https://x.com/a.jpg', isPrimary: false };
  const b = { id: 'b', url: 'https://x.com/b.jpg', isPrimary: true };
  it('is the photo marked primary', () => {
    expect(primaryPhoto([a, b])).toBe(b);
  });
  it('is the first photo when none is marked', () => {
    expect(primaryPhoto([a, { ...a, id: 'c' }])).toBe(a);
  });
  it('is null when there are no photos', () => {
    expect(primaryPhoto([])).toBeNull();
  });
});
