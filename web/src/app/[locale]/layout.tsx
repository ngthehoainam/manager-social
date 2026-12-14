import type { Metadata } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Toaster } from '@/components/ui/sonner';
import '../globals.css';

export const metadata: Metadata = {
  title: { default: 'Quản lý thông tin trên các nền tảng', template: '%s | Quản lý thông tin trên các nền tảng' },
  description: 'Quản lý thông tin trên các nền tảng',
  icons: {
    icon: { url: '/brand/atom.svg', type: 'image/svg+xml', sizes: 'any' },
    apple: { url: '/brand/atom-180.png', sizes: '180x180', type: 'image/png' }
  }
};
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>
          {children}
          <Toaster richColors />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
