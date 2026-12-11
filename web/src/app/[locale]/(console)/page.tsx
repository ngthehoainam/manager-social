import { getTranslations } from 'next-intl/server';
import { PageHeading } from '@/components/ui/page-heading';

export default async function DashboardPage() {
  const t = await getTranslations();
  return <PageHeading eyebrow={t('common.management')} title={t('nav.dashboard')} description={t('dashboard.description')} />;
}
