import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileContentSections } from '@/components/profile/ProfileContentSections';
import '@/lib/i18n';
import type { ProfileContent } from '@/lib/app-content/use-profile-content';

const mocks = vi.hoisted(() => ({ content: null as unknown }));

vi.mock('@/lib/app-content/use-profile-content', () => ({
  useProfileContent: () => mocks.content,
}));

const LEGAL = {
  privacy: 'https://mlock.in/policy',
  terms: 'https://mlock.in/terms',
  walletTerms: 'https://mlock.in/wallet-terms',
};

const EMPTY: ProfileContent = { faqs: [], support: [], social: [], legal: LEGAL };

const LOADED: ProfileContent = {
  faqs: [{ id: 'f1', question: 'How do I book?', answer: 'Open the Home tab.' }],
  support: [
    { key: 'whatsapp', href: 'https://wa.me/919999999999', detail: null },
    { key: 'call', href: 'tel:1234567', detail: '1234567' },
    { key: 'email', href: 'mailto:help@mlock.in', detail: 'help@mlock.in' },
  ],
  social: [
    { key: 'instagram', href: 'https://instagram.com/mlock' },
    { key: 'website', href: 'https://mlock.in' },
  ],
  legal: { ...LEGAL, terms: 'https://x.in/terms' },
};

function linkOf(text: string): HTMLElement | null {
  return screen.getByText(text).closest('a');
}

beforeEach(() => {
  mocks.content = EMPTY;
});

describe('ProfileContentSections', () => {
  it('shows only the Legal section when nothing has been loaded', () => {
    render(<ProfileContentSections />);
    expect(screen.queryByText('Help & Support')).toBeNull();
    expect(screen.queryByText('FAQs')).toBeNull();
    expect(screen.queryByText('Follow Us')).toBeNull();
    expect(screen.getByText('Legal')).toBeTruthy();
    expect(linkOf('Privacy Policy')?.getAttribute('href')).toBe('https://mlock.in/policy');
    expect(linkOf('Terms of Service')?.getAttribute('href')).toBe('https://mlock.in/terms');
    expect(linkOf('Wallet Terms')?.getAttribute('href')).toBe('https://mlock.in/wallet-terms');
  });

  it('opens the legal pages in a new tab', () => {
    render(<ProfileContentSections />);
    const link = linkOf('Privacy Policy');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('uses the legal links it was given', () => {
    mocks.content = LOADED;
    render(<ProfileContentSections />);
    expect(linkOf('Terms of Service')?.getAttribute('href')).toBe('https://x.in/terms');
  });

  it('shows the Help & Support rows, with the number and the email as the subtitle', () => {
    mocks.content = LOADED;
    render(<ProfileContentSections />);
    expect(screen.getByText('Help & Support')).toBeTruthy();
    expect(linkOf('Chat on WhatsApp')?.getAttribute('href')).toBe('https://wa.me/919999999999');
    expect(linkOf('Call Us')?.getAttribute('href')).toBe('tel:1234567');
    expect(screen.getByText('1234567')).toBeTruthy();
    expect(linkOf('Email Support')?.getAttribute('href')).toBe('mailto:help@mlock.in');
    expect(screen.getByText('help@mlock.in')).toBeTruthy();
  });

  it('shows only the Help & Support rows that exist', () => {
    mocks.content = { ...EMPTY, support: [{ key: 'email', href: 'mailto:help@mlock.in', detail: 'help@mlock.in' }] };
    render(<ProfileContentSections />);
    expect(screen.getByText('Email Support')).toBeTruthy();
    expect(screen.queryByText('Call Us')).toBeNull();
    expect(screen.queryByText('Chat on WhatsApp')).toBeNull();
  });

  it('shows the FAQs, with each answer hidden until its question is pressed', () => {
    mocks.content = LOADED;
    render(<ProfileContentSections />);
    expect(screen.getByText('FAQs')).toBeTruthy();
    expect(screen.getByText('How do I book?')).toBeTruthy();
    expect(screen.queryByText('Open the Home tab.')).toBeNull();
    fireEvent.click(screen.getByText('How do I book?'));
    expect(screen.getByText('Open the Home tab.')).toBeTruthy();
  });

  it('shows a Follow Us chip for each link, in a new tab, and none for Twitter', () => {
    mocks.content = LOADED;
    render(<ProfileContentSections />);
    expect(screen.getByText('Follow Us')).toBeTruthy();
    const instagram = linkOf('Instagram');
    expect(instagram?.getAttribute('href')).toBe('https://instagram.com/mlock');
    expect(instagram?.getAttribute('target')).toBe('_blank');
    expect(instagram?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(linkOf('Website')?.getAttribute('href')).toBe('https://mlock.in');
    expect(screen.queryByText('Twitter')).toBeNull();
    expect(screen.queryByText('YouTube')).toBeNull();
  });
});
