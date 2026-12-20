import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/server/session';
import { socialGet } from '@/features/social/server';
import { ClassificationSettings } from '@/features/social/components/classification-settings';
import type { SocialCategory } from '@/features/social/types';
import { PageHeading } from '@/components/ui/page-heading';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const categories = await socialGet<SocialCategory[]>('/categories');
  return (
    <>
      <PageHeading eyebrow="Cấu hình" title="Danh mục" description="" />
      <ClassificationSettings kind="categories" items={categories} platforms={[]} />
    </>
  );
}
