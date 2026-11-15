import { describe, expect, it, vi } from 'vitest';
import type { Api } from '@/lib/create-api';
import { savePin } from '@/lib/pin/save-pin';

function fakeApi(post: ReturnType<typeof vi.fn>): Pick<Api, 'post'> {
  return { post } as unknown as Pick<Api, 'post'>;
}

describe('savePin', () => {
  it('sends the PIN to the server with the sign-in token', async () => {
    const post = vi.fn().mockResolvedValue({});
    await savePin(fakeApi(post), 'token-1', '123456');
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/api/v1/users/me/pin', { pin: '123456' }, 'token-1');
  });

  it('keeps leading zeros', async () => {
    const post = vi.fn().mockResolvedValue({});
    await savePin(fakeApi(post), 'token-1', '000123');
    expect(post).toHaveBeenCalledWith('/api/v1/users/me/pin', { pin: '000123' }, 'token-1');
  });

  it.each(['', '12345', '1234567', 'abcdef', '12 456', '12345a'])('refuses %j without calling the server', async (pin) => {
    const post = vi.fn().mockResolvedValue({});
    await expect(savePin(fakeApi(post), 'token-1', pin)).rejects.toThrow();
    expect(post).not.toHaveBeenCalled();
  });

  it('lets a refusal from the server through, unchanged, so the screen can show its words', async () => {
    const refusal = new Error('That PIN is too easy to guess.');
    const post = vi.fn().mockRejectedValue(refusal);
    await expect(savePin(fakeApi(post), 'token-1', '123456')).rejects.toBe(refusal);
  });
});
