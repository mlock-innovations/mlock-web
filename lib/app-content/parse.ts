import { invalidResponse, isRecord } from '@/lib/money-flow/read-helpers';

export interface AppFaq {
  readonly id: string;
  readonly questionEn: string;
  readonly answerEn: string;
  readonly questionHi: string | null;
  readonly answerHi: string | null;
}

export interface AppSettings {
  readonly supportPhone: string;
  readonly supportEmail: string;
  readonly whatsappNumber: string;
  readonly instagramUrl: string;
  readonly youtubeUrl: string;
  readonly linkedinUrl: string;
  readonly websiteUrl: string;
  readonly termsUrl: string;
  readonly privacyUrl: string;
  readonly walletTermsUrl: string;
}

export interface AppContent {
  readonly faqs: readonly AppFaq[];
  readonly settings: AppSettings;
}

/** Text with the spaces trimmed off; anything that is not text counts as empty. */
function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function readHindi(value: unknown): string | null {
  const text = readText(value);
  return text === '' ? null : text;
}

/** One FAQ, or null when it cannot be shown (no id, or no English question or answer). */
function readFaq(value: unknown): AppFaq | null {
  if (isRecord(value)) {
    const id = readText(value.id);
    const questionEn = readText(value.questionEn);
    const answerEn = readText(value.answerEn);
    if (id === '' || questionEn === '' || answerEn === '') return null;
    return {
      id,
      questionEn,
      answerEn,
      questionHi: readHindi(value.questionHi),
      answerHi: readHindi(value.answerHi),
    };
  }
  return null;
}

function readSettings(raw: Record<string, unknown>): AppSettings {
  return {
    supportPhone: readText(raw.support_phone),
    supportEmail: readText(raw.support_email),
    whatsappNumber: readText(raw.whatsapp_number),
    instagramUrl: readText(raw.instagram_url),
    youtubeUrl: readText(raw.youtube_url),
    linkedinUrl: readText(raw.linkedin_url),
    websiteUrl: readText(raw.website_url),
    termsUrl: readText(raw.terms_url),
    privacyUrl: readText(raw.privacy_url),
    walletTermsUrl: readText(raw.wallet_terms_url),
  };
}

/**
 * Reads the `data` part of GET /api/v1/app-content once, so the page never has to doubt it.
 * An answer of the wrong shape is refused; a single broken FAQ is skipped.
 */
export function parseAppContent(data: unknown): AppContent {
  if (isRecord(data)) {
    const rawFaqs = data.faqs;
    const rawSettings = data.settings;
    if (Array.isArray(rawFaqs) && isRecord(rawSettings)) {
      const items: readonly unknown[] = rawFaqs;
      const faqs: AppFaq[] = [];
      for (const item of items) {
        const faq = readFaq(item);
        if (faq !== null) faqs.push(faq);
      }
      return { faqs, settings: readSettings(rawSettings) };
    }
  }
  throw invalidResponse();
}
