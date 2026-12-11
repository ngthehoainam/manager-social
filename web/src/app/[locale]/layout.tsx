import type { Metadata } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Toaster } from '@/components/ui/sonner';
import '../globals.css';

export const metadata: Metadata = {
  title: { default: 'Tâm Việt TAEKWONDO', template: '%s | Tâm Việt TAEKWONDO' },
  description: 'Hệ thống quản lý câu lạc bộ Tâm Việt TAEKWONDO',
  icons: {
    icon: [16, 32, 48, 192, 512].map((size) => ({ url: `/brand/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
    apple: [{ url: '/brand/icon-180.png', sizes: '180x180', type: 'image/png' }]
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
