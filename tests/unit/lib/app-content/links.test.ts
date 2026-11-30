import { describe, expect, it } from 'vitest';
import type { AppSettings } from '@/lib/app-content/parse';
import { legalLinks, safeWebUrl, socialLinks, supportRows } from '@/lib/app-content/links';

const EMPTY: AppSettings = {
  supportPhone: '',
  supportEmail: '',
  whatsappNumber: '',
  instagramUrl: '',
  youtubeUrl: '',
  linkedinUrl: '',
  websiteUrl: '',
  termsUrl: '',
  privacyUrl: '',
  walletTermsUrl: '',
};

function settings(overrides: Partial<AppSettings>): AppSettings {
  return { ...EMPTY, ...overrides };
}

describe('safeWebUrl', () => {
  it('accepts http and https links and trims the spaces around them', () => {
    expect(safeWebUrl('https://mlock.in')).toBe('https://mlock.in');
    expect(safeWebUrl('http://mlock.in/page')).toBe('http://mlock.in/page');
    expect(safeWebUrl('  https://mlock.in  ')).toBe('https://mlock.in');
  });

  it.each([
    '',
    '   ',
    'mlock.in',
    '//evil.example',
    'ftp://mlock.in',
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'data:text/html,hello',
    'vbscript:msgbox(1)',
    'not a link',
  ])('refuses %j', (bad) => {
    expect(safeWebUrl(bad)).toBeNull();
  });
});

describe('supportRows', () => {
  it('shows nothing when nothing is set', () => {
    expect(supportRows(EMPTY)).toEqual([]);
  });

  it('opens WhatsApp with the digits of the number only', () => {
    expect(supportRows(settings({ whatsappNumber: '+91 98765-43210' }))).toEqual([
      { key: 'whatsapp', href: 'https://wa.me/919876543210', detail: null },
    ]);
  });

  it('skips WhatsApp when the number has no digits', () => {
    expect(supportRows(settings({ whatsappNumber: 'call us' }))).toEqual([]);
  });

  it('shows the phone as typed and dials it without spaces', () => {
    expect(supportRows(settings({ supportPhone: '+91 12345 67890' }))).toEqual([
      { key: 'call', href: 'tel:+911234567890', detail: '+91 12345 67890' },
    ]);
  });

  it('skips a phone that does not look like a phone number', () => {
    expect(supportRows(settings({ supportPhone: 'ask at the desk' }))).toEqual([]);
    expect(supportRows(settings({ supportPhone: 'javascript:alert(1)' }))).toEqual([]);
  });

  it('shows the email and writes to it', () => {
    expect(supportRows(settings({ supportEmail: 'help@mlock.in' }))).toEqual([
      { key: 'email', href: 'mailto:help@mlock.in', detail: 'help@mlock.in' },
    ]);
  });

  it('skips an email that does not look like an email', () => {
    expect(supportRows(settings({ supportEmail: 'help at mlock' }))).toEqual([]);
  });

  it('lists the rows in the phone order: WhatsApp, call, email', () => {
    const rows = supportRows(settings({ supportEmail: 'a@b.in', supportPhone: '1234567', whatsappNumber: '919999999999' }));
    expect(rows.map((r) => r.key)).toEqual(['whatsapp', 'call', 'email']);
  });
});

describe('socialLinks', () => {
  it('shows nothing when nothing is set', () => {
    expect(socialLinks(EMPTY)).toEqual([]);
  });

  it('lists Instagram, YouTube, LinkedIn and Website in that order, only the ones set', () => {
    const links = socialLinks(
      settings({
        websiteUrl: 'https://mlock.in',
        instagramUrl: 'https://instagram.com/mlock',
        linkedinUrl: 'https://linkedin.com/company/mlock',
      }),
    );
    expect(links).toEqual([
      { key: 'instagram', href: 'https://instagram.com/mlock' },
      { key: 'linkedin', href: 'https://linkedin.com/company/mlock' },
      { key: 'website', href: 'https://mlock.in' },
    ]);
  });

  it('leaves out a link that is not a safe web address', () => {
    expect(socialLinks(settings({ youtubeUrl: 'javascript:alert(1)', websiteUrl: 'mlock.in' }))).toEqual([]);
  });
});

describe('legalLinks', () => {
  it('uses the links the admin saved', () => {
    expect(
      legalLinks(settings({ privacyUrl: 'https://x.in/p', termsUrl: 'https://x.in/t', walletTermsUrl: 'https://x.in/w' })),
    ).toEqual({ privacy: 'https://x.in/p', terms: 'https://x.in/t', walletTerms: 'https://x.in/w' });
  });

  it('falls back to the MLock pages when a link is empty', () => {
    expect(legalLinks(EMPTY)).toEqual({
      privacy: 'https://mlock.in/policy',
      terms: 'https://mlock.in/terms',
      walletTerms: 'https://mlock.in/wallet-terms',
    });
  });

  it('falls back too when the saved link is not a safe web address', () => {
    expect(legalLinks(settings({ privacyUrl: 'javascript:alert(1)' })).privacy).toBe('https://mlock.in/policy');
  });
});
