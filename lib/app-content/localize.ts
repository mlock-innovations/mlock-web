import type { AppFaq } from '@/lib/app-content/parse';

export interface LocalFaq {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

/**
 * Picks the language of each FAQ the way the phone does: Hindi only when the app is in Hindi
 * and BOTH Hindi texts exist, otherwise the English pair. Never a Hindi question with an English answer.
 */
export function localizeFaqs(faqs: readonly AppFaq[], language: string): LocalFaq[] {
  const inHindi = language.startsWith('hi');
  return faqs.map((faq) => {
    if (inHindi && faq.questionHi !== null && faq.answerHi !== null) {
      return { id: faq.id, question: faq.questionHi, answer: faq.answerHi };
    }
    return { id: faq.id, question: faq.questionEn, answer: faq.answerEn };
  });
}
