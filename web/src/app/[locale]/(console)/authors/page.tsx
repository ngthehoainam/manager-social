import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { requireUser } from '@/lib/server/session';
import { PageHeading } from '@/components/ui/page-heading';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { socialGet } from '@/features/social/server';
import { AuthorForm } from '@/features/social/components/author-form';
import type { PageResult, SocialAuthor, SocialCategory, SocialGroup, SocialPlatform } from '@/features/social/types';

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; platformId?: string; groupId?: string; categoryId?: string }>;
}) {
  const { locale } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const filters = await searchParams;
  const query = new URLSearchParams();
  if (filters.page) query.set('page', filters.page);
  if (filters.platformId) query.set('platformId', filters.platformId);
  if (filters.groupId) query.set('groupId', filters.groupId);
  if (filters.categoryId) query.set('categoryId', filters.categoryId);
  const [authors, platforms, groups, categories, t, nav] = await Promise.all([
    socialGet<PageResult<SocialAuthor>>(`/authors?${query.toString()}`),
    socialGet<SocialPlatform[]>('/platforms'),
    socialGet<SocialGroup[]>(`/groups${filters.platformId ? `?platformId=${encodeURIComponent(filters.platformId)}` : ''}`),
    socialGet<SocialCategory[]>('/categories'),
    getTranslations('social'),
    getTranslations('nav')
  ]);
  const linkFor = (page: number) => {
    const q = new URLSearchParams(query);
    q.set('page', String(page));
    return `/authors?${q.toString()}`;
  };
  return (
    <>
      <PageHeading eyebrow={nav('socialGroup')} title={nav('authors')} description={`${authors.total} ${nav('authors').toLowerCase()}`} />
      <section className="social-card">
        <h2>{t('addAuthor')}</h2>
        <AuthorForm platforms={platforms.filter((p) => Boolean(p.active))} />
      </section>
      <Card className="mb-4 p-4 sm:p-5">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-44 flex-1 gap-1.5 text-sm font-medium">
            {t('platform')}
            <NativeSelect name="platformId" defaultValue={filters.platformId ?? ''}>
              <NativeSelectOption value="">{t('all')}</NativeSelectOption>
              {platforms.map((platform) => (
                <NativeSelectOption value={platform.id} key={platform.id}>
                  {platform.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="grid min-w-44 flex-1 gap-1.5 text-sm font-medium">
            Nhóm
            <NativeSelect name="groupId" defaultValue={filters.groupId ?? ''}>
              <NativeSelectOption value="">Tất cả</NativeSelectOption>
              {groups.map((item) => (
                <NativeSelectOption value={item.id} key={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="grid min-w-44 flex-1 gap-1.5 text-sm font-medium">
            Danh mục
            <NativeSelect name="categoryId" defaultValue={filters.categoryId ?? ''}>
              <NativeSelectOption value="">Tất cả</NativeSelectOption>
              {categories.map((item) => (
                <NativeSelectOption value={item.id} key={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <Button type="submit">{t('filter')}</Button>
          {(filters.platformId || filters.groupId || filters.categoryId) && (
            <Button variant="ghost" asChild>
              <Link href="/authors">{t('clearFilters')}</Link>
            </Button>
          )}
        </form>
      </Card>
      <div className="social-list">
        {authors.total === 0 && (
          <p className="social-card" role="status">
            {t(filters.platformId || filters.groupId || filters.categoryId ? 'noMatchingAuthors' : 'noAuthors')}
          </p>
        )}
        {authors.items.map((author) => (
          <article className="social-card" key={author.id}>
            <Link href={`/authors/${author.id}`}>
              <strong>{author.display_name || author.external_id || t('awaitingReview')}</strong>
            </Link>
            <p>
              {author.platform_name} · {author.external_id || t('awaitingReview')}
              {author.group_name ? ` · ${author.group_name}` : ''}
              {author.category_name ? ` · ${author.category_name}` : ''}
            </p>
          </article>
        ))}
      </div>
      <div className="social-pagination">
        {authors.page > 1 && <Link href={linkFor(authors.page - 1)}>{t('previous')}</Link>}
        {authors.page * authors.pageSize < authors.total && <Link href={linkFor(authors.page + 1)}>{t('next')}</Link>}
      </div>
    </>
  );
}
