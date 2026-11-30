import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseAppContent } from '@/lib/app-content/parse';

const FULL_SETTINGS = {
  support_phone: '+911234567890',
  support_email: 'help@mlock.in',
  whatsapp_number: '+91 98765 43210',
  instagram_url: 'https://instagram.com/mlock',
  youtube_url: 'https://youtube.com/@mlock',
  linkedin_url: 'https://linkedin.com/company/mlock',
  website_url: 'https://mlock.in',
  terms_url: 'https://mlock.in/terms',
  privacy_url: 'https://mlock.in/policy',
  wallet_terms_url: 'https://mlock.in/wallet-terms',
};

const FAQ = { id: 'f1', questionEn: 'Q one?', answerEn: 'A one.', questionHi: 'प्रश्न एक?', answerHi: 'उत्तर एक।' };

describe('parseAppContent', () => {
  it('reads the FAQs and every setting, turning server names into our names', () => {
    expect(parseAppContent({ faqs: [FAQ], settings: FULL_SETTINGS })).toEqual({
      faqs: [FAQ],
      settings: {
        supportPhone: '+911234567890',
        supportEmail: 'help@mlock.in',
        whatsappNumber: '+91 98765 43210',
        instagramUrl: 'https://instagram.com/mlock',
        youtubeUrl: 'https://youtube.com/@mlock',
        linkedinUrl: 'https://linkedin.com/company/mlock',
        websiteUrl: 'https://mlock.in',
        termsUrl: 'https://mlock.in/terms',
        privacyUrl: 'https://mlock.in/policy',
        walletTermsUrl: 'https://mlock.in/wallet-terms',
      },
    });
  });

  it('keeps the FAQs in the order the server sent them', () => {
    const second = { ...FAQ, id: 'f2', questionEn: 'Q two?' };
    const third = { ...FAQ, id: 'f3', questionEn: 'Q three?' };
    const result = parseAppContent({ faqs: [third, FAQ, second], settings: {} });
    expect(result.faqs.map((f) => f.id)).toEqual(['f3', 'f1', 'f2']);
  });

  it('accepts an empty list of FAQs', () => {
    expect(parseAppContent({ faqs: [], settings: {} }).faqs).toEqual([]);
  });

  it('turns a missing, blank or non-text Hindi text into null', () => {
    const result = parseAppContent({
      faqs: [
        { id: 'a', questionEn: 'Q', answerEn: 'A' },
        { id: 'b', questionEn: 'Q', answerEn: 'A', questionHi: '   ', answerHi: '' },
        { id: 'c', questionEn: 'Q', answerEn: 'A', questionHi: 5, answerHi: null },
      ],
      settings: {},
    });
    for (const faq of result.faqs) {
      expect(faq.questionHi).toBeNull();
      expect(faq.answerHi).toBeNull();
    }
  });

  it('skips a broken FAQ and still shows the good ones', () => {
    const result = parseAppContent({
      faqs: [
        'not an object',
        null,
        { questionEn: 'No id', answerEn: 'A' },
        { id: 'x', questionEn: '', answerEn: 'A' },
        { id: 'y', questionEn: 'Q', answerEn: '   ' },
        { id: 'z', questionEn: 'Q', answerEn: 42 },
        FAQ,
      ],
      settings: {},
    });
    expect(result.faqs).toEqual([FAQ]);
  });

  it('trims the text of every setting', () => {
    const result = parseAppContent({ faqs: [], settings: { support_email: '  help@mlock.in  ', website_url: ' https://mlock.in ' } });
    expect(result.settings.supportEmail).toBe('help@mlock.in');
    expect(result.settings.websiteUrl).toBe('https://mlock.in');
  });

  it('turns a missing or non-text setting into an empty string', () => {
    const result = parseAppContent({ faqs: [], settings: { support_phone: 123, youtube_url: null } });
    expect(result.settings).toEqual({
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
    });
  });

  it('ignores settings and fields it does not know', () => {
    const result = parseAppContent({ faqs: [{ ...FAQ, sortOrder: 3 }], settings: { kiosk_idle_mode: 'x', support_email: 'a@b.in' } });
    expect(result.faqs).toEqual([FAQ]);
    expect(result.settings.supportEmail).toBe('a@b.in');
  });

  it.each([undefined, null, 'text', 7, []])('refuses an answer that is not an object (%s)', (bad) => {
    expect(() => parseAppContent(bad)).toThrow(ApiError);
    expect(() => parseAppContent(bad)).toThrow(expect.objectContaining({ status: 502 }));
  });

  it('refuses an answer whose FAQs are not a list', () => {
    expect(() => parseAppContent({ faqs: 'nope', settings: {} })).toThrow(expect.objectContaining({ status: 502 }));
    expect(() => parseAppContent({ settings: {} })).toThrow(expect.objectContaining({ status: 502 }));
  });

  it('refuses an answer whose settings are not an object', () => {
    expect(() => parseAppContent({ faqs: [], settings: 'nope' })).toThrow(expect.objectContaining({ status: 502 }));
    expect(() => parseAppContent({ faqs: [] })).toThrow(expect.objectContaining({ status: 502 }));
  });
});
