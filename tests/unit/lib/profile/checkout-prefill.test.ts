import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchCheckoutPrefill, parseCheckoutPrefill } from '@/lib/profile/checkout-prefill';
import { fakeApi } from '../money-flow/test-helpers';

const USER = {
  userId: 'u1',
  phoneNumber: '+919876543210',
  fullName: 'Asha Rao',
  email: 'asha@example.com',
  isActive: true,
};

describe('parseCheckoutPrefill', () => {
  it('takes the name, email and phone number of the signed-in person', () => {
    expect(parseCheckoutPrefill({ user: USER })).toEqual({
      name: 'Asha Rao',
      email: 'asha@example.com',
      contact: '+919876543210',
    });
  });

  it('trims stray spaces', () => {
    expect(parseCheckoutPrefill({ user: { ...USER, fullName: '  Asha Rao ', email: ' asha@example.com ' } })).toEqual({
      name: 'Asha Rao',
      email: 'asha@example.com',
      contact: '+919876543210',
    });
  });

  it('leaves out what the profile does not have', () => {
    expect(parseCheckoutPrefill({ user: { ...USER, fullName: null, email: null } })).toEqual({
      contact: '+919876543210',
    });
    expect(parseCheckoutPrefill({ user: { ...USER, fullName: '   ', email: '' } })).toEqual({
      contact: '+919876543210',
    });
  });

  it('leaves out a field that is not text', () => {
    expect(parseCheckoutPrefill({ user: { ...USER, phoneNumber: 9876543210, fullName: 5 } })).toEqual({
      email: 'asha@example.com',
    });
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['an empty answer', {}],
    ['a missing user', { user: null }],
    ['a list', []],
    ['text', 'user'],
  ])('gives an empty prefill, never an error, for %s', (_name, data) => {
    expect(parseCheckoutPrefill(data)).toEqual({});
  });
});

describe('fetchCheckoutPrefill', () => {
  it('asks for the signed-in profile with the login token and reads it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { user: USER } });
    await expect(fetchCheckoutPrefill(api, 'tok')).resolves.toEqual({
      name: 'Asha Rao',
      email: 'asha@example.com',
      contact: '+919876543210',
    });
    expect(get).toHaveBeenCalledWith('/api/v1/auth/me', 'tok');
  });

  it('gives an empty prefill for an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(null);
    await expect(fetchCheckoutPrefill(api, 'tok')).resolves.toEqual({});
  });

  it('lets a failed request through to the caller', async () => {
    const { api, get } = fakeApi();
    const failure = new ApiError(0, 'offline', undefined, { isNetwork: true });
    get.mockRejectedValue(failure);
    await expect(fetchCheckoutPrefill(api, 'tok')).rejects.toBe(failure);
  });
});
