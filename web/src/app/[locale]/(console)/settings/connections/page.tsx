import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/session';
import { PageHeading } from '@/components/ui/page-heading';
import { socialGet } from '@/features/social/server';
import { ConnectionSettings } from '@/features/social/components/connection-settings';
import type { SocialConnection, SocialPlatform } from '@/features/social/types';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const [connections, platforms, nav] = await Promise.all([
    socialGet<SocialConnection[]>('/connections'),
    socialGet<SocialPlatform[]>('/platforms'),
    getTranslations('nav')
  ]);
  return (
    <>
      <PageHeading eyebrow={nav('settingsGroup')} title={nav('connections')} description="" />
      <ConnectionSettings connections={connections} platforms={platforms} />
    </>
  );
}
