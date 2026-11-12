import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';

const ROOT = process.cwd();
const FOLDERS = [
  'components/stations',
  'lib/stations',
  'app/(app)/station',
  'components/booking-flow',
  'lib/booking-flow',
  'app/(app)/booking/phone-storage',
  'app/(app)/booking/duration',
  'app/(app)/booking/payment',
  'components/booking-screen',
  'lib/bookings',
];

function sourceFiles(folder: string): string[] {
  const full = resolve(ROOT, folder);
  return readdirSync(full).flatMap((name) => {
    const path = join(full, name);
    if (statSync(path).isDirectory()) return sourceFiles(join(folder, name));
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

function lookup(key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), en);
}

describe('station screens: text keys', () => {
  const files = FOLDERS.flatMap(sourceFiles);

  it('finds the screen files', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it('every t("...") key used by the station screens exists in the English text file', () => {
    const missing: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/\bt\(\s*'([A-Za-z0-9_.]+)'/g)) {
        const key = match[1] ?? '';
        if (typeof lookup(key) !== 'string') missing.push(`${file.replace(ROOT, '')}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('no station screen writes a text key as a template string, which this check could not see', () => {
    const risky = files.filter((file) => /\bt\(\s*`/.test(readFileSync(file, 'utf8')));
    expect(risky).toEqual([]);
  });
});
