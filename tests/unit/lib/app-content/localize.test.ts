import { describe, expect, it } from 'vitest';
import type { AppFaq } from '@/lib/app-content/parse';
import { localizeFaqs } from '@/lib/app-content/localize';

const BOTH: AppFaq = { id: 'a', questionEn: 'Q en', answerEn: 'A en', questionHi: 'Q hi', answerHi: 'A hi' };
const ENGLISH_ONLY: AppFaq = { id: 'b', questionEn: 'Q2 en', answerEn: 'A2 en', questionHi: null, answerHi: null };

describe('localizeFaqs', () => {
  it('shows the English text when the language is English', () => {
    expect(localizeFaqs([BOTH], 'en')).toEqual([{ id: 'a', question: 'Q en', answer: 'A en' }]);
  });

  it('shows the Hindi text when the language is Hindi and both Hindi texts exist', () => {
    expect(localizeFaqs([BOTH], 'hi')).toEqual([{ id: 'a', question: 'Q hi', answer: 'A hi' }]);
  });

  it('treats a regional Hindi code like Hindi', () => {
    expect(localizeFaqs([BOTH], 'hi-IN')[0]?.question).toBe('Q hi');
  });

  it('falls back to English for the whole FAQ when only one Hindi text exists, never mixing the two', () => {
    const onlyQuestion: AppFaq = { ...BOTH, answerHi: null };
    const onlyAnswer: AppFaq = { ...BOTH, questionHi: null };
    expect(localizeFaqs([onlyQuestion], 'hi')).toEqual([{ id: 'a', question: 'Q en', answer: 'A en' }]);
    expect(localizeFaqs([onlyAnswer], 'hi')).toEqual([{ id: 'a', question: 'Q en', answer: 'A en' }]);
  });

  it('decides each FAQ on its own', () => {
    expect(localizeFaqs([BOTH, ENGLISH_ONLY], 'hi')).toEqual([
      { id: 'a', question: 'Q hi', answer: 'A hi' },
      { id: 'b', question: 'Q2 en', answer: 'A2 en' },
    ]);
  });

  it('uses English for any language it does not have Hindi for', () => {
    expect(localizeFaqs([BOTH], 'fr')[0]?.question).toBe('Q en');
    expect(localizeFaqs([BOTH], '')[0]?.question).toBe('Q en');
  });

  it('keeps the order and handles an empty list', () => {
    expect(localizeFaqs([ENGLISH_ONLY, BOTH], 'en').map((f) => f.id)).toEqual(['b', 'a']);
    expect(localizeFaqs([], 'hi')).toEqual([]);
  });
});
