import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { PageHeading } from '@/components/ui/page-heading';
import { FollowButton } from './follow-button';
import { socialGet } from '../server';
import type { PageResult, SocialGroup, SocialPlatform, SocialPost } from '../types';

type Filters = { platformId?: string; groupId?: string; from?: string; to?: string; page?: string };

export async function PostsList({ followed, filters }: { followed: boolean; filters: Filters }) {
  const t = await getTranslations('social');
  const nav = await getTranslations('nav');
  const [platforms, groups] = await Promise.all([
    socialGet<SocialPlatform[]>('/platforms'),
    socialGet<SocialGroup[]>(`/groups${filters.platformId ? `?platformId=${encodeURIComponent(filters.platformId)}` : ''}`)
  ]);
  const query = new URLSearchParams();
  for (const key of ['platformId', 'groupId', 'from', 'to', 'page'] as const) if (filters[key]) query.set(key, filters[key]);
  if (followed) query.set('follow', 'true');
  const result = await socialGet<PageResult<SocialPost>>(`/posts?${query.toString()}`);
  const pageHref = (page: number) => {
    const next = new URLSearchParams(query);
    next.delete('follow');
    next.set('page', String(page));
    return `${followed ? '/followed' : '/posts'}?${next.toString()}`;
  };
  return <>
    <PageHeading eyebrow={nav('socialGroup')} title={nav(followed ? 'followed' : 'posts')} description={`${result.total} ${nav('posts').toLowerCase()}`} />
    <form className="social-filters" method="get">
      <label>{t('platform')}<select name="platformId" defaultValue={filters.platformId ?? ''}><option value="">{t('all')}</option>{platforms.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <label>{t('group')}<select name="groupId" defaultValue={filters.groupId ?? ''}><option value="">{t('all')}</option>{groups.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <label>{t('from')}<input name="from" type="date" defaultValue={filters.from ?? ''} /></label>
      <label>{t('to')}<input name="to" type="date" defaultValue={filters.to ?? ''} /></label>
      <button type="submit">{t('filter')}</button>
    </form>
    <div className="social-list">
      {result.items.length === 0 && <p>{t('unknown')}</p>}
      {result.items.map((post) => <article className="social-card" key={post.id}>
        <div className="social-card-heading"><Link href={`/posts/${post.id}`}>{post.content?.slice(0, 120) || post.external_post_id}</Link><FollowButton id={post.id} followed={Boolean(post.is_follow)} /></div>
        <p>{post.platform_name}{post.group_name ? ` · ${post.group_name}` : ''} · {post.published_at ? post.published_precision === 'date' ? post.published_at : new Date(post.published_at).toLocaleString() : t('unknown')}</p>
        <p>{t('interactions')}: {post.interactions ?? t('unknown')} · {t('sourceComments')}: {post.comments_reported ?? t('unknown')} · {t('importedComments')}: {post.comments_imported}</p>
        {post.author_id && <Link href={`/authors/${post.author_id}`}>{post.author_name || post.source_author_name || t('author')}</Link>}
      </article>)}
    </div>
    <div className="social-pagination">{result.page > 1 && <Link href={pageHref(result.page - 1)}>{t('previous')}</Link>}<span>{result.page}</span>{result.page * result.pageSize < result.total && <Link href={pageHref(result.page + 1)}>{t('next')}</Link>}</div>
  </>;
}
