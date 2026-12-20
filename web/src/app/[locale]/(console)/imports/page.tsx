import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/session';
import { PageHeading } from '@/components/ui/page-heading';
import { socialGet } from '@/features/social/server';
import { CsvImport } from '@/features/social/components/csv-import';
import type { SocialGroup, SocialPlatform } from '@/features/social/types';

type ImportBatch = {
  id: string;
  source: string;
  status: string;
  total_rows: number;
  created_rows: number;
  updated_rows: number;
  duplicate_rows: number;
  conflict_rows: number;
  error_rows: number;
  created_at: number;
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const [platforms, groups, batches, nav, t] = await Promise.all([
    socialGet<SocialPlatform[]>('/platforms'),
    socialGet<SocialGroup[]>('/groups'),
    socialGet<ImportBatch[]>('/import-batches'),
    getTranslations('nav'),
    getTranslations('social')
  ]);
  return (
    <>
      <PageHeading eyebrow={nav('settingsGroup')} title={nav('imports')} description="" />
      <CsvImport platforms={platforms} groups={groups} />
      <section className="social-card">
        <h2>{t('importHistory')}</h2>
        {batches.length === 0 && <p>{t('unknown')}</p>}
        {batches.map((batch) => (
          <p key={batch.id}>
            {new Date(batch.created_at * 1000).toLocaleString(locale)} · {batch.source} · {batch.status} · {t('created')}:{' '}
            {batch.created_rows} · {t('updated')}: {batch.updated_rows} · {t('conflict')}: {batch.conflict_rows} · {t('error')}:{' '}
            {batch.error_rows}
          </p>
        ))}
      </section>
    </>
  );
}
