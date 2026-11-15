import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { ENGLISH_DAY_TEXT } from '@/lib/dates/day-label';
import { DAY_TEXT_KEYS, buildDayText } from '@/lib/dates/day-text';

function lookup(dictionary: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    return node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
  }, dictionary);
}

/** A translator that reads one dictionary, and says plainly when a text is missing. */
function translatorFor(dictionary: unknown) {
  return (key: string): string => {
    const found = lookup(dictionary, key);
    return typeof found === 'string' ? found : `MISSING:${key}`;
  };
}

describe('buildDayText', () => {
  it('gives exactly the words English users saw before, from the English dictionary', () => {
    expect(buildDayText(translatorFor(en), 'en')).toEqual(ENGLISH_DAY_TEXT);
  });

  it('gives Hindi words and Hindi dates from the Hindi dictionary', () => {
    const text = buildDayText(translatorFor(hi), 'hi');
    expect(text.locale).toBe('hi-IN');
    for (const field of ['today', 'yesterday', 'lastWeek', 'earlierThisMonth', 'lastMonth', 'earlier'] as const) {
      expect(text[field]).not.toContain('MISSING');
      expect(text[field]).not.toBe(ENGLISH_DAY_TEXT[field]);
    }
  });

  it('writes dates in Hindi for any Hindi language code, and in Indian English for the rest', () => {
    const translate = translatorFor(en);
    expect(buildDayText(translate, 'hi').locale).toBe('hi-IN');
    expect(buildDayText(translate, 'hi-IN').locale).toBe('hi-IN');
    expect(buildDayText(translate, 'en').locale).toBe('en-IN');
    expect(buildDayText(translate, 'en-US').locale).toBe('en-IN');
  });
});

describe('the day heading texts', () => {
  it.each(Object.values(DAY_TEXT_KEYS))('has text for %s in English and in Hindi', (key) => {
    expect(typeof lookup(en, key)).toBe('string');
    expect(typeof lookup(hi, key)).toBe('string');
    expect(lookup(en, key)).not.toBe('');
    expect(lookup(hi, key)).not.toBe('');
  });
});
