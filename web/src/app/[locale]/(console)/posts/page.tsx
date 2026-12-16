import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/server/session';
import { PostsList } from '@/features/social/components/posts-list';

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  return <PostsList followed={false} filters={await searchParams} />;
}
