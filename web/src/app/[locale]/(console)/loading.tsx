import { getTranslations } from 'next-intl/server';
import { LoadingState } from '@/components/ui/feedback';

export default async function ConsoleLoading() {
  const t = await getTranslations('common');
  return <LoadingState>{t('loading')}</LoadingState>;
}
