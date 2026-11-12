import { describe, expect, it } from 'vitest';
import { sleep } from '@/lib/money-flow/sleep';

describe('sleep', () => {
  it('waits and then finishes', async () => {
    await expect(sleep(1)).resolves.toBeUndefined();
  });
});
