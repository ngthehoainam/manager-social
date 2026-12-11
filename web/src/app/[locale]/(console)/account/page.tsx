import { AccountPage } from '@/features/auth/components/account-page';
import { requireUser } from '@/lib/server/session';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <AccountPage user={await requireUser(locale)} />;
}
