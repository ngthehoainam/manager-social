'use client';

import { useTranslations } from 'next-intl';
import { PageHeading } from '@/components/ui/page-heading';
import { ErrorNotice } from '@/components/ui/feedback';

export default function ConsoleError({ retry }: { error: Error; retry: () => void }) {
  const t = useTranslations();
  return (
    <>
      <PageHeading eyebrow={t('common.management')} title={t('ui.loadErrorTitle')} description={t('ui.loadErrorDescription')} />
      <ErrorNotice onRetry={retry}>{t('errors.unavailable')}</ErrorNotice>
    </>
  );
}
