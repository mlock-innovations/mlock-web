import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';

type Json = string | { [key: string]: Json };

function flatten(node: Json, prefix = ''): Record<string, string> {
  if (typeof node === 'string') return { [prefix]: node };
  return Object.entries(node).reduce<Record<string, string>>(
    (all, [key, value]) => ({ ...all, ...flatten(value, prefix ? `${prefix}.${key}` : key) }),
    {},
  );
}

function placeholders(text: string): string {
  return [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)]
    .map((match) => match[1])
    .sort()
    .join(',');
}

const english = flatten(en as Json);
const hindi = flatten(hi as Json);

describe('translation files', () => {
  it('English and Hindi have exactly the same keys', () => {
    const missingInHindi = Object.keys(english).filter((key) => !(key in hindi));
    const missingInEnglish = Object.keys(hindi).filter((key) => !(key in english));
    expect({ missingInHindi, missingInEnglish }).toEqual({ missingInHindi: [], missingInEnglish: [] });
  });

  it('every text uses the same {{placeholders}} in both languages', () => {
    const different = Object.keys(english).filter(
      (key) => key in hindi && placeholders(english[key]) !== placeholders(hindi[key]),
    );
    expect(different).toEqual([]);
  });
});
