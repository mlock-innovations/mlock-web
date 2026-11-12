import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { APP_CONTENT_QUERY_KEY } from '@/lib/app-content/query-keys';
import type { AppContent } from '@/lib/app-content/parse';
import { useProfileContent } from '@/lib/app-content/use-profile-content';

const mocks = vi.hoisted(() => ({ fetchAppContent: vi.fn(), language: 'en' }));

vi.mock('@/lib/api', () => ({ api: { get: vi.fn() } }));
vi.mock('@/lib/app-content/api', () => ({ fetchAppContent: mocks.fetchAppContent }));
vi.mock('@/lib/i18n/use-language', () => ({
  useLanguage: () => ({ language: mocks.language, setLanguage: vi.fn() }),
}));

const CONTENT: AppContent = {
  faqs: [{ id: 'f1', questionEn: 'Q en', answerEn: 'A en', questionHi: 'Q hi', answerHi: 'A hi' }],
  settings: {
    supportPhone: '1234567',
    supportEmail: 'help@mlock.in',
    whatsappNumber: '919999999999',
    instagramUrl: 'https://instagram.com/mlock',
    youtubeUrl: '',
    linkedinUrl: '',
    websiteUrl: '',
    termsUrl: 'https://x.in/terms',
    privacyUrl: '',
    walletTermsUrl: '',
  },
};

const FALLBACK_LEGAL = {
  privacy: 'https://mlock.in/policy',
  terms: 'https://mlock.in/terms',
  walletTerms: 'https://mlock.in/wallet-terms',
};

function setup(seed?: AppContent) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (seed !== undefined) client.setQueryData(APP_CONTENT_QUERY_KEY, seed);
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  return renderHook(() => useProfileContent(), { wrapper });
}

beforeEach(() => {
  mocks.fetchAppContent.mockReset();
  mocks.language = 'en';
});

describe('useProfileContent', () => {
  it('shows nothing extra and keeps the fallback legal links while the content is loading', () => {
    mocks.fetchAppContent.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    expect(result.current).toEqual({ faqs: [], support: [], social: [], legal: FALLBACK_LEGAL });
  });

  it('builds the FAQs, support rows, social links and legal links from the loaded content', async () => {
    mocks.fetchAppContent.mockResolvedValue(CONTENT);
    const { result } = setup();
    await waitFor(() => expect(result.current.faqs).toHaveLength(1));
    expect(result.current.faqs).toEqual([{ id: 'f1', question: 'Q en', answer: 'A en' }]);
    expect(result.current.support.map((r) => r.key)).toEqual(['whatsapp', 'call', 'email']);
    expect(result.current.social).toEqual([{ key: 'instagram', href: 'https://instagram.com/mlock' }]);
    expect(result.current.legal).toEqual({ ...FALLBACK_LEGAL, terms: 'https://x.in/terms' });
  });

  it('shows the FAQs in Hindi when the app is in Hindi', async () => {
    mocks.language = 'hi';
    mocks.fetchAppContent.mockResolvedValue(CONTENT);
    const { result } = setup();
    await waitFor(() => expect(result.current.faqs).toHaveLength(1));
    expect(result.current.faqs[0]).toEqual({ id: 'f1', question: 'Q hi', answer: 'A hi' });
  });

  it('shows nothing extra and does not break when the content cannot be loaded', async () => {
    mocks.fetchAppContent.mockRejectedValue(new ApiError(0, 'No connection', undefined, { isNetwork: true }));
    const { result } = setup();
    await waitFor(() => expect(mocks.fetchAppContent).toHaveBeenCalled());
    expect(result.current).toEqual({ faqs: [], support: [], social: [], legal: FALLBACK_LEGAL });
  });

  it('asks the server again every time the page opens, even when it already has a copy', async () => {
    const fresh: AppContent = { ...CONTENT, faqs: [{ id: 'f2', questionEn: 'New Q', answerEn: 'New A', questionHi: null, answerHi: null }] };
    mocks.fetchAppContent.mockResolvedValue(fresh);
    const { result } = setup(CONTENT);
    expect(result.current.faqs[0]?.id).toBe('f1');
    await waitFor(() => expect(result.current.faqs[0]?.id).toBe('f2'));
    expect(mocks.fetchAppContent).toHaveBeenCalledTimes(1);
  });
});
