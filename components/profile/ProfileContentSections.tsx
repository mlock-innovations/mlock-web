'use client';

import { FileText, Globe, Mail, MessageCircle, Phone, ShieldCheck, Wallet } from 'lucide-react';
import type { ElementType } from 'react';
import { FaInstagram, FaLinkedin, FaYoutube } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { FAQItem } from '@/components/profile/FAQItem';
import { MenuRow } from '@/components/profile/MenuRow';
import { Section } from '@/components/profile/Section';
import type { SocialKey, SupportKey } from '@/lib/app-content/links';
import { useProfileContent } from '@/lib/app-content/use-profile-content';

interface SupportLook {
  readonly icon: ElementType;
  readonly iconBg: string;
  readonly iconColor: string;
  readonly labelKey: string;
  /** Set when the row has fixed wording under its title; otherwise the phone number or email is shown. */
  readonly subtitleKey: string | null;
}

const SUPPORT_LOOK: Readonly<Record<SupportKey, SupportLook>> = {
  whatsapp: { icon: MessageCircle, iconBg: '#f0fdf4', iconColor: '#16a34a', labelKey: 'profile.menu.whatsappChat', subtitleKey: 'profile.menu.whatsappChatSub' },
  call: { icon: Phone, iconBg: '#eff6ff', iconColor: '#2563eb', labelKey: 'profile.menu.callUs', subtitleKey: null },
  email: { icon: Mail, iconBg: '#fdf4ff', iconColor: '#9333ea', labelKey: 'profile.menu.emailSupport', subtitleKey: null },
};

const SOCIAL_LOOK: Readonly<Record<SocialKey, { readonly icon: ElementType; readonly color: string; readonly labelKey: string }>> = {
  instagram: { icon: FaInstagram, color: '#e1306c', labelKey: 'profile.social.instagram' },
  youtube: { icon: FaYoutube, color: '#ff0000', labelKey: 'profile.social.youtube' },
  linkedin: { icon: FaLinkedin, color: '#0077b5', labelKey: 'profile.social.linkedin' },
  website: { icon: Globe, color: '#0f172a', labelKey: 'profile.social.website' },
};

/**
 * The Profile sections the admin panel controls, in the phone's order: Help & Support, FAQs, Follow Us, Legal.
 * The first three show only when the admin has set something; Legal always shows.
 */
export function ProfileContentSections() {
  const { t } = useTranslation();
  const { faqs, support, social, legal } = useProfileContent();

  return (
    <>
      {support.length > 0 && (
        <Section title={t('profile.sections.helpSupport')}>
          {support.map((row, index) => {
            const look = SUPPORT_LOOK[row.key];
            return (
              <MenuRow
                key={row.key}
                icon={look.icon}
                iconBg={look.iconBg}
                iconColor={look.iconColor}
                label={t(look.labelKey)}
                subtitle={look.subtitleKey === null ? (row.detail ?? undefined) : t(look.subtitleKey)}
                href={row.href}
                hideBorder={index === support.length - 1}
              />
            );
          })}
        </Section>
      )}

      {faqs.length > 0 && (
        <Section title={t('profile.sections.faqs')}>
          {faqs.map((faq) => (
            <FAQItem key={faq.id} q={faq.question} a={faq.answer} />
          ))}
        </Section>
      )}

      {social.length > 0 && (
        <Section title={t('profile.sections.followUs')}>
          <div style={{ display: 'flex', gap: 10, padding: 16 }}>
            {social.map((link) => {
              const look = SOCIAL_LOOK[link.key];
              const Icon = look.icon;
              return (
                <a
                  key={link.key}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '14px 8px', borderRadius: 12, background: '#f8fafc', textDecoration: 'none' }}
                >
                  <Icon size={20} color={look.color} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>{t(look.labelKey)}</span>
                </a>
              );
            })}
          </div>
        </Section>
      )}

      <Section title={t('profile.sections.legal')}>
        <MenuRow icon={FileText} iconBg="#f8fafc" iconColor="#64748b" label={t('profile.menu.privacyPolicy')} href={legal.privacy} />
        <MenuRow icon={ShieldCheck} iconBg="#f8fafc" iconColor="#64748b" label={t('profile.menu.termsOfService')} href={legal.terms} />
        <MenuRow icon={Wallet} iconBg="#f8fafc" iconColor="#64748b" label={t('profile.menu.walletTerms')} href={legal.walletTerms} hideBorder />
      </Section>
    </>
  );
}
