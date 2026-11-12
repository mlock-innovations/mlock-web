import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchEmailProfile, sendEmailCode, verifyEmailCode } from '@/lib/email-verification/api';

describe('fetchEmailProfile', () => {
  it('asks for the signed-in user and reads the email and whether it is verified', async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: { user: { email: 'a@b.com', emailVerified: true } } });
    await expect(fetchEmailProfile({ get }, 'tok')).resolves.toEqual({ email: 'a@b.com', verified: true });
    expect(get).toHaveBeenCalledWith('/api/v1/auth/me', 'tok');
  });

  it('refuses an answer with no user in it', async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: {} });
    const result = fetchEmailProfile({ get }, 'tok');
    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({ status: 502 });
  });

  it('refuses an empty answer', async () => {
    const get = vi.fn().mockResolvedValue(undefined);
    await expect(fetchEmailProfile({ get }, 'tok')).rejects.toMatchObject({ status: 502 });
  });

  it('passes a failed request on unchanged', async () => {
    const failure = new ApiError(0, 'No connection', undefined, { isNetwork: true });
    const get = vi.fn().mockRejectedValue(failure);
    await expect(fetchEmailProfile({ get }, 'tok')).rejects.toBe(failure);
  });
});

describe('sendEmailCode', () => {
  it('asks for a code and reads how long to wait before another', async () => {
    const post = vi.fn().mockResolvedValue({ success: true, data: { sent: true, retryAfterSeconds: 45 } });
    await expect(sendEmailCode({ post }, 'tok')).resolves.toEqual({ retryAfterSeconds: 45 });
    expect(post).toHaveBeenCalledWith('/api/v1/users/me/email/send-code', {}, 'tok');
  });

  it('uses the usual wait when the answer cannot be read, because the email was already sent', async () => {
    const post = vi.fn().mockResolvedValue(undefined);
    await expect(sendEmailCode({ post }, 'tok')).resolves.toEqual({ retryAfterSeconds: 60 });
  });

  it('passes a failed request on unchanged', async () => {
    const failure = new ApiError(429, 'Wait', undefined, { code: 'EMAIL_CODE_COOLDOWN' });
    const post = vi.fn().mockRejectedValue(failure);
    await expect(sendEmailCode({ post }, 'tok')).rejects.toBe(failure);
  });
});

describe('verifyEmailCode', () => {
  it('sends the code and finishes quietly when it is right', async () => {
    const post = vi.fn().mockResolvedValue({ success: true, data: { user: {} } });
    await expect(verifyEmailCode({ post }, 'tok', '123456')).resolves.toBeUndefined();
    expect(post).toHaveBeenCalledWith('/api/v1/users/me/email/verify', { code: '123456' }, 'tok');
  });

  it('passes a failed request on unchanged', async () => {
    const failure = new ApiError(400, 'Incorrect code. 4 attempts left.', undefined, { code: 'EMAIL_CODE_INVALID' });
    const post = vi.fn().mockRejectedValue(failure);
    await expect(verifyEmailCode({ post }, 'tok', '000000')).rejects.toBe(failure);
  });
});
