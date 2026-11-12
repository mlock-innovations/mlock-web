import type { AppSettings } from '@/lib/app-content/parse';

export type SupportKey = 'whatsapp' | 'call' | 'email';
export type SocialKey = 'instagram' | 'youtube' | 'linkedin' | 'website';

export interface SupportRow {
  readonly key: SupportKey;
  readonly href: string;
  /** What to show under the row's title (the phone number or the email); null when the row has fixed wording. */
  readonly detail: string | null;
}

export interface SocialLink {
  readonly key: SocialKey;
  readonly href: string;
}

export interface LegalLinks {
  readonly privacy: string;
  readonly terms: string;
  readonly walletTerms: string;
}

const PHONE_PATTERN = /^\+?[0-9][0-9\s()-]{2,}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_PRIVACY_URL = 'https://mlock.in/policy';
const DEFAULT_TERMS_URL = 'https://mlock.in/terms';
const DEFAULT_WALLET_TERMS_URL = 'https://mlock.in/wallet-terms';

/**
 * The link if it is a real http or https address, otherwise null.
 * The admin types these links, and a link such as "javascript:..." must never become clickable on the web.
 */
export function safeWebUrl(raw: string): string | null {
  const text = raw.trim();
  if (text === '') return null;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:' ? text : null;
  } catch {
    return null;
  }
}

/** Help & Support rows in the phone's order (WhatsApp, call, email), each only when its setting is usable. */
export function supportRows(settings: AppSettings): SupportRow[] {
  const rows: SupportRow[] = [];

  const digits = settings.whatsappNumber.replace(/\D/g, '');
  if (digits !== '') {
    rows.push({ key: 'whatsapp', href: `https://wa.me/${digits}`, detail: null });
  }

  const phone = settings.supportPhone;
  if (PHONE_PATTERN.test(phone)) {
    rows.push({ key: 'call', href: `tel:${phone.replace(/\s+/g, '')}`, detail: phone });
  }

  const email = settings.supportEmail;
  if (EMAIL_PATTERN.test(email)) {
    rows.push({ key: 'email', href: `mailto:${email}`, detail: email });
  }

  return rows;
}

/** Follow Us links in the phone's order, each only when its setting is a safe web address. */
export function socialLinks(settings: AppSettings): SocialLink[] {
  const candidates: ReadonlyArray<readonly [SocialKey, string]> = [
    ['instagram', settings.instagramUrl],
    ['youtube', settings.youtubeUrl],
    ['linkedin', settings.linkedinUrl],
    ['website', settings.websiteUrl],
  ];
  const links: SocialLink[] = [];
  for (const [key, raw] of candidates) {
    const href = safeWebUrl(raw);
    if (href !== null) links.push({ key, href });
  }
  return links;
}

/** The three legal pages: the admin's link when it is safe, otherwise the MLock page the phone falls back to. */
export function legalLinks(settings: AppSettings): LegalLinks {
  return {
    privacy: safeWebUrl(settings.privacyUrl) ?? DEFAULT_PRIVACY_URL,
    terms: safeWebUrl(settings.termsUrl) ?? DEFAULT_TERMS_URL,
    walletTerms: safeWebUrl(settings.walletTermsUrl) ?? DEFAULT_WALLET_TERMS_URL,
  };
}
