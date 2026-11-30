import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchPinStatus, parsePinStatus } from '@/lib/money-flow/phone-storage/pin-status';
import { fakeApi } from '../test-helpers';

describe('parsePinStatus', () => {
  it('reads a PIN that is set', () => {
    expect(parsePinStatus({ hasPin: true, isTemporary: false })).toEqual({ hasPin: true, isTemporary: false });
  });
  it('reads a temporary PIN', () => {
    expect(parsePinStatus({ hasPin: true, isTemporary: true })).toEqual({ hasPin: true, isTemporary: true });
  });
  it('treats a missing temporary flag as not temporary', () => {
    expect(parsePinStatus({ hasPin: false })).toEqual({ hasPin: false, isTemporary: false });
  });
  it.each([
    ['nothing', null],
    ['no hasPin', {}],
    ['hasPin as text', { hasPin: 'true' }],
    ['hasPin as a number', { hasPin: 1 }],
  ])('refuses %s', (_label, data) => {
    expect(() => parsePinStatus(data)).toThrow(ApiError);
  });
});

describe('fetchPinStatus', () => {
  it('asks the server, with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { hasPin: true } });
    await expect(fetchPinStatus(api, 'tok')).resolves.toEqual({ hasPin: true, isTemporary: false });
    expect(get).toHaveBeenCalledWith('/api/v1/users/me/pin-status', 'tok');
  });
  it('refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: {} });
    await expect(fetchPinStatus(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });
});
