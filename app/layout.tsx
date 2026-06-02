import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Providers } from '@/lib/providers';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'MLock — Smart Locker Stations',
    template: '%s | MLock',
  },
  description:
    'Secure, affordable locker storage at railway stations, malls, and airports across India. Book online, unlock with your phone.',
  keywords: ['locker storage', 'luggage storage', 'smart lockers', 'India', 'railway station locker'],
  openGraph: {
    type: 'website',
    siteName: 'MLock',
    title: 'MLock — Smart Locker Stations',
    description:
      'Secure, affordable locker storage at railway stations, malls, and airports across India.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
