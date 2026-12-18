import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Toaster } from '@/components/ui/sonner';
import localFont from 'next/font/local';
import { cookies } from 'next/headers';
import '../globals.css';

const inter = localFont({ src: '../fonts/inter-variable.ttf', variable: '--font-inter', weight: '100 900', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Manager Social', template: '%s | Manager Social' },
  description: 'Quản lý thông tin trên các nền tảng',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { url: '/favicon.ico', type: 'image/x-icon', sizes: 'any' }
    ],
    apple: { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }
  }
};
export const viewport: Viewport = { themeColor: '#1D4ED8' };
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const theme = (await cookies()).get('ms_theme')?.value === 'dark' ? 'dark' : 'light';
  if (!hasLocale(routing.locales, locale)) notFound();
  return (
    <html lang={locale} className={theme}>
      <body className={inter.variable}>
        <NextIntlClientProvider>
          {children}
          <Toaster richColors />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
