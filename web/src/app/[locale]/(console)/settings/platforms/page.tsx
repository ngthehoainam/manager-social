import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/session';
import { PageHeading } from '@/components/ui/page-heading';
import { socialGet } from '@/features/social/server';
import { PlatformSettings } from '@/features/social/components/platform-settings';
import type { SocialPlatform } from '@/features/social/types';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const [platforms, nav] = await Promise.all([socialGet<SocialPlatform[]>('/platforms'), getTranslations('nav')]);
  return (
    <>
      <PageHeading eyebrow={nav('settingsGroup')} title={nav('platforms')} description="" />
      <PlatformSettings platforms={platforms} />
    </>
  );
}
