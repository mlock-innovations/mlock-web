import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/lib/i18n';
import hi from '@/lib/i18n/locales/hi.json';

afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('i18n', () => {
  it('starts in English with the texts available straight away', () => {
    expect(i18n.t('common.cancel')).toBe('Cancel');
  });

  it('fills in values without escaping them', () => {
    expect(i18n.t('auth.otpSent', { phone: '+91 98765 43210' })).toBe('Code sent to +91 98765 43210');
  });

  it('switches to Hindi', async () => {
    await i18n.changeLanguage('hi');
    expect(hi.common.cancel).not.toBe('Cancel');
    expect(i18n.t('common.cancel')).toBe(hi.common.cancel);
  });
});
