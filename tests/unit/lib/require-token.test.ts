import { describe, expect, it } from 'vitest';
import { requireToken } from '@/lib/require-token';

describe('requireToken', () => {
  it('gives back a real token', () => {
    expect(requireToken('abc')).toBe('abc');
  });
  it.each([[null], [undefined], ['']])('refuses %s', (value) => {
    expect(() => requireToken(value)).toThrow('Not signed in');
  });
});
