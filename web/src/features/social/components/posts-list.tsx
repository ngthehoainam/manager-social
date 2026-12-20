import { getTranslations } from 'next-intl/server';
import { ArrowDownToLine, FileText, ListFilter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Link } from '@/i18n/navigation';
import { PageHeading } from '@/components/ui/page-heading';
import { FollowButton } from './follow-button';
import { ExportPostsButton } from './export-posts-button';
import { socialGet } from '../server';
import type { PageResult, SocialCategory, SocialGroup, SocialPlatform, SocialPost } from '../types';

type Filters = { platformId?: string; groupId?: string; categoryId?: string; from?: string; to?: string; page?: string };

export async function PostsList({ followed, filters }: { followed: boolean; filters: Filters }) {
  const t = await getTranslations('social');
  const nav = await getTranslations('nav');
  const [platforms, groups, categories] = await Promise.all([
    socialGet<SocialPlatform[]>('/platforms'),
    socialGet<SocialGroup[]>(`/groups${filters.platformId ? `?platformId=${encodeURIComponent(filters.platformId)}` : ''}`),
    socialGet<SocialCategory[]>('/categories')
  ]);
  const query = new URLSearchParams();
  for (const key of ['platformId', 'groupId', 'categoryId', 'from', 'to', 'page'] as const) if (filters[key]) query.set(key, filters[key]);
  if (followed) query.set('follow', 'true');
  const exportQuery = new URLSearchParams(query);
  exportQuery.delete('page');
  const result = await socialGet<PageResult<SocialPost>>(`/posts?${query.toString()}`);
  const pageHref = (page: number) => {
    const next = new URLSearchParams(query);
    next.delete('follow');
    next.set('page', String(page));
    return `${followed ? '/followed' : '/posts'}?${next.toString()}`;
  };
  const hasFilters = Boolean(filters.platformId || filters.groupId || filters.categoryId || filters.from || filters.to);
  const canGoBack = result.page > 1;
  const canGoForward = result.page * result.pageSize < result.total;
  const listHref = followed ? '/followed' : '/posts';
  return (
    <>
      <PageHeading
        eyebrow={nav('socialGroup')}
        title={nav(followed ? 'followed' : 'posts')}
        description={t('postCount', { count: result.total })}
        action={<ExportPostsButton key={exportQuery.toString()} query={exportQuery.toString()} disabled={result.total === 0} />}
      />
      <Card className="mb-5 p-4 sm:p-5">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto] xl:items-end">
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            {t('platform')}
            <NativeSelect name="platformId" defaultValue={filters.platformId ?? ''}>
              <NativeSelectOption value="">{t('all')}</NativeSelectOption>
              {platforms.map((item) => (
                <NativeSelectOption value={item.id} key={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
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
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            {t('group')}
            <NativeSelect name="groupId" defaultValue={filters.groupId ?? ''}>
              <NativeSelectOption value="">{t('all')}</NativeSelectOption>
              {groups.map((item) => (
                <NativeSelectOption value={item.id} key={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            {t('from')}
            <Input name="from" type="date" defaultValue={filters.from ?? ''} />
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            {t('to')}
            <Input name="to" type="date" defaultValue={filters.to ?? ''} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">
              <ListFilter />
              {t('filter')}
            </Button>
            {hasFilters && (
              <Button variant="ghost" asChild>
                <Link href={listHref}>{t('clearFilters')}</Link>
              </Button>
            )}
          </div>
        </form>
      </Card>
      {result.items.length === 0 ? (
        <Card className="items-center gap-3 px-6 py-12 text-center">
          <div className="rounded-xl bg-accent p-3 text-primary">
            <FileText aria-hidden="true" />
          </div>
          <h2 className="font-semibold">{t(hasFilters ? 'noMatchingPosts' : followed ? 'noFollowedPosts' : 'noPosts')}</h2>
          {!hasFilters && (
            <Button variant="outline" asChild>
              <Link href={followed ? '/posts' : '/imports'}>
                {followed ? <FileText /> : <ArrowDownToLine />}
                {nav(followed ? 'posts' : 'imports')}
              </Link>
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-3">
          {result.items.map((post) => (
            <article key={post.id}>
              <Card className="gap-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant="secondary" className="max-w-full whitespace-normal wrap-anywhere">
                      {post.platform_name}
                    </Badge>
                    {post.group_name && <span className="min-w-0 wrap-anywhere">{post.group_name}</span>}
                    {post.category_name && <span className="min-w-0 wrap-anywhere">{post.category_name}</span>}
                    {post.published_at && (
                      <time dateTime={post.published_at}>
                        {post.published_precision === 'date'
                          ? post.published_at
                          : new Date(post.published_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                      </time>
                    )}
                  </div>
                  <FollowButton id={post.id} followed={Boolean(post.is_follow)} />
                </div>
                <h2 className="font-semibold wrap-anywhere">
                  <Link className="text-primary hover:underline" href={`/posts/${post.id}`}>
                    {post.content?.slice(0, 120) || post.external_post_id}
                  </Link>
                </h2>
                <div className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-3 text-sm text-muted-foreground">
                  <span>
                    {t('interactions')}: {post.interactions ?? t('unknown')}
                  </span>
                  <span>
                    {t('sourceComments')}: {post.comments_reported ?? t('unknown')}
                  </span>
                  <span>
                    {t('importedComments')}: {post.comments_imported}
                  </span>
                  <Link className="font-medium text-primary hover:underline" href={`/posts/${post.id}#comments`}>
                    {t('comments')}
                  </Link>
                  {post.author_id && (
                    <Link className="min-w-0 wrap-anywhere text-primary hover:underline" href={`/authors/${post.author_id}`}>
                      {post.author_name || post.source_author_name || t('author')}
                    </Link>
                  )}
                </div>
              </Card>
            </article>
          ))}
        </div>
      )}
      {(canGoBack || canGoForward) && (
        <nav aria-label={t('postPagination')} className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {canGoBack && (
            <Button variant="outline" asChild>
              <Link href={pageHref(result.page - 1)}>{t('previous')}</Link>
            </Button>
          )}
          <span>{t('pageNumber', { page: result.page })}</span>
          {canGoForward && (
            <Button variant="outline" asChild>
              <Link href={pageHref(result.page + 1)}>{t('next')}</Link>
            </Button>
          )}
        </nav>
      )}
    </>
  );
}
