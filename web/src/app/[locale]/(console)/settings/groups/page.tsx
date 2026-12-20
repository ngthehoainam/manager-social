import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/server/session';
import { socialGet } from '@/features/social/server';
import { ClassificationSettings } from '@/features/social/components/classification-settings';
import type { SocialGroup, SocialPlatform } from '@/features/social/types';
import { PageHeading } from '@/components/ui/page-heading';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const [groups, platforms] = await Promise.all([socialGet<SocialGroup[]>('/groups'), socialGet<SocialPlatform[]>('/platforms')]);
  return (
    <>
      <PageHeading eyebrow="Cấu hình" title="Nhóm" description="" />
      <ClassificationSettings kind="groups" items={groups} platforms={platforms} />
    </>
  );
}
