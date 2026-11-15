import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// lib/env.ts reads the setting once, when it is first imported. Each test therefore sets the
// setting first, clears the module cache, and imports the file fresh.

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('API_BASE_URL', () => {
  it('is the backend address from NEXT_PUBLIC_API_URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.test');

    const { API_BASE_URL } = await import('@/lib/env');

    expect(API_BASE_URL).toBe('https://api.test');
  });

  it('stops with a clear message when the setting is blank, instead of guessing an address', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');

    await expect(import('@/lib/env')).rejects.toThrow(/NEXT_PUBLIC_API_URL/);
  });
});
