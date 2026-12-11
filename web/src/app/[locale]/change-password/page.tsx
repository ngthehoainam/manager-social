import { redirect } from 'next/navigation';
import { ForcedPasswordChange } from '@/features/auth/components/forced-password-change';
import { getSessionUser } from '@/lib/server/session';
export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await getSessionUser(locale);
  if (!user.mustChangePassword) redirect(`/${locale}/account`);
  return <ForcedPasswordChange email={user.email} />;
}
