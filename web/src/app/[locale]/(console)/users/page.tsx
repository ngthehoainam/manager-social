import { notFound } from 'next/navigation';
import { UsersPage } from '@/features/users/components/users-page';
import { requireUser } from '@/lib/server/session';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser(locale);
  if (user.role !== 'super_admin') notFound();
  return <UsersPage currentUserId={user.id} />;
}
