import { describe, expect, it } from 'vitest';
import { readApiBaseUrl } from '@/lib/read-api-base-url';

// The backend address the web app talks to. A missing or wrong address must stop the app loudly,
// never fall back to some other server (especially production).

describe('reading the backend address', () => {
  it('accepts a clean https address', () => {
    expect(readApiBaseUrl('https://pre-stage.api.mlock.in')).toBe('https://pre-stage.api.mlock.in');
  });

  it('accepts plain http for local testing', () => {
    expect(readApiBaseUrl('http://localhost:3000')).toBe('http://localhost:3000');
    expect(readApiBaseUrl('http://192.168.0.102:3000')).toBe('http://192.168.0.102:3000');
  });

  it('removes spaces around the address', () => {
    expect(readApiBaseUrl('  https://api.mlock.in  ')).toBe('https://api.mlock.in');
  });

  it('removes slashes at the end', () => {
    expect(readApiBaseUrl('https://api.mlock.in/')).toBe('https://api.mlock.in');
    expect(readApiBaseUrl('https://api.mlock.in///')).toBe('https://api.mlock.in');
  });

  it.each([undefined, '', '   '])('refuses a missing address (%j) and names the setting', (value) => {
    expect(() => readApiBaseUrl(value)).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it('refuses an address without http:// or https://', () => {
    expect(() => readApiBaseUrl('api.mlock.in')).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it('refuses other kinds of address', () => {
    expect(() => readApiBaseUrl('ftp://api.mlock.in')).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it('refuses an address that already has a path, because the app adds /api/v1 itself', () => {
    expect(() => readApiBaseUrl('https://api.mlock.in/api/v1')).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it('refuses an address with a query or a fragment', () => {
    expect(() => readApiBaseUrl('https://api.mlock.in?x=1')).toThrow(/NEXT_PUBLIC_API_URL/);
    expect(() => readApiBaseUrl('https://api.mlock.in#top')).toThrow(/NEXT_PUBLIC_API_URL/);
  });
});
