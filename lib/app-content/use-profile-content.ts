'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { fetchAppContent } from '@/lib/app-content/api';
import { legalLinks, socialLinks, supportRows } from '@/lib/app-content/links';
import type { LegalLinks, SocialLink, SupportRow } from '@/lib/app-content/links';
import { localizeFaqs } from '@/lib/app-content/localize';
import type { LocalFaq } from '@/lib/app-content/localize';
import type { AppSettings } from '@/lib/app-content/parse';
import { APP_CONTENT_QUERY_KEY } from '@/lib/app-content/query-keys';
import { useLanguage } from '@/lib/i18n/use-language';

/** Everything the Profile page needs from the admin panel, ready to draw. */
export interface ProfileContent {
  readonly faqs: readonly LocalFaq[];
  readonly support: readonly SupportRow[];
  readonly social: readonly SocialLink[];
  readonly legal: LegalLinks;
}

const NO_SETTINGS: AppSettings = {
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

/**
 * Loads the admin-managed content and shapes it for the Profile page.
 * While loading, or when loading fails, the FAQ, support and social lists are empty (those sections just
 * do not show) and the legal links use the MLock pages, so the Profile page itself never breaks.
 */
export function useProfileContent(): ProfileContent {
  const { language } = useLanguage();
  // Never show an old copy: ask the server again every time the page opens, like the phone does.
  const content = useQuery({
    queryKey: APP_CONTENT_QUERY_KEY,
    queryFn: () => fetchAppContent(api),
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const data = content.data;

  return useMemo(() => {
    const settings = data?.settings ?? NO_SETTINGS;
    return {
      faqs: localizeFaqs(data?.faqs ?? [], language),
      support: supportRows(settings),
      social: socialLinks(settings),
      legal: legalLinks(settings),
    };
  }, [data, language]);
}
