import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';

const PAGE = readFileSync(resolve(process.cwd(), 'app/(app)/profile/page.tsx'), 'utf-8');

/** English sentences that used to be written straight into the page. They now come from the dictionary. */
const OLD_ENGLISH = [
  'Edit Profile',
  'Full Name',
  'Your full name',
  'you@example.com',
  'Save Changes',
  'Saving...',
  'Failed to update profile',
  'Please enter a valid email address',
  'MLock User',
  'load some account details',
  'Your wallet is currently locked',
  "'Suspended'",
  'Booking History',
  'View all past and active bookings',
  'Wallet & Transactions',
  'Add money, view transaction history',
  'Log Out',
];

function lookup(source: unknown, path: string): unknown {
  let node: unknown = source;
  for (const part of path.split('.')) {
    if (typeof node === 'object' && node !== null && part in node) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return node;
}

const USED_KEYS = [...new Set([...PAGE.matchAll(/\bt\(\s*'([^']+)'/g)].map((match) => match[1] ?? ''))].filter((key) => key !== '');

describe('Profile page texts', () => {
  it.each(OLD_ENGLISH)('no longer has %j written into the page', (text) => {
    expect(PAGE.includes(text)).toBe(false);
  });

  it('has no section title or row label written as plain English', () => {
    expect(PAGE).not.toMatch(/\btitle="/);
    expect(PAGE).not.toMatch(/\blabel="/);
    expect(PAGE).not.toMatch(/\bsubtitle="/);
  });

  it('has no plain English heading, tile name or button text between tags', () => {
    expect(PAGE).not.toMatch(/>\s*(Edit|Wallet|Status|Account|Active)\s*</);
  });

  it('uses dictionary keys at all', () => {
    expect(USED_KEYS.length).toBeGreaterThan(10);
  });

  it.each(USED_KEYS)('has the key %s in English and in Hindi', (key) => {
    expect(typeof lookup(en, key)).toBe('string');
    expect(typeof lookup(hi, key)).toBe('string');
  });
});
