import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { requireUser } from '@/lib/server/session';
import { socialGet } from '@/features/social/server';
import { AuthorForm } from '@/features/social/components/author-form';
import { ClassificationForm } from '@/features/social/components/classification-form';
import type { SocialAuthor, SocialCategory, SocialComment, SocialGroup, SocialPlatform, SocialPost } from '@/features/social/types';
import { PageHeading } from '@/components/ui/page-heading';

type ContentPage<T> = { items: T[]; total: number; page: number };

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ postPage?: string; commentPage?: string }>;
}) {
  const { locale, id } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const filters = await searchParams;
  const query = new URLSearchParams();
  if (filters.postPage) query.set('postPage', filters.postPage);
  if (filters.commentPage) query.set('commentPage', filters.commentPage);
  const [detail, platforms, t] = await Promise.all([
    socialGet<{
      author: SocialAuthor;
      posts: ContentPage<SocialPost>;
      comments: ContentPage<SocialComment & { post_id: string; group_name: string | null }>;
    }>(`/authors/${encodeURIComponent(id)}?${query.toString()}`),
    socialGet<SocialPlatform[]>('/platforms'),
    getTranslations('social')
  ]);
  const [groups, categories] = await Promise.all([
    socialGet<SocialGroup[]>(`/groups?platformId=${encodeURIComponent(detail.author.platform_id)}`),
    socialGet<SocialCategory[]>('/categories')
  ]);
  const pageHref = (kind: 'postPage' | 'commentPage', page: number) => {
    const q = new URLSearchParams(query);
    q.set(kind, String(page));
    return `/authors/${id}?${q.toString()}`;
  };
  return (
    <div className="social-detail">
      <Link href="/authors">← {t('author')}</Link>
      <PageHeading
        eyebrow={t('author')}
        title={detail.author.display_name || detail.author.external_id || t('awaitingReview')}
        description={`${detail.author.platform_name} · ${detail.author.identity_namespace || t('awaitingReview')}`}
      />
      <section className="social-card">
        <h2>{t('editAuthor')}</h2>
        <AuthorForm author={detail.author} platforms={platforms} />
      </section>
      <ClassificationForm
        kind="authors"
        id={id}
        groupId={detail.author.group_id}
        categoryId={detail.author.category_id}
        groups={groups}
        categories={categories}
      />
      <section>
        <h2>
          {t('postsByAuthor')} ({detail.posts.total})
        </h2>
        {detail.posts.items.length === 0 && <p>{t('unknown')}</p>}
        {detail.posts.items.map((post) => (
          <article className="social-card" key={post.id}>
            <Link href={`/posts/${post.id}`}>{post.content?.slice(0, 160) || post.external_post_id}</Link>
            <p>
              {post.group_name || t('group')} · {post.published_at || t('unknown')}
            </p>
          </article>
        ))}
        <div className="social-pagination">
          {detail.posts.page > 1 && <Link href={pageHref('postPage', detail.posts.page - 1)}>{t('previous')}</Link>}
          {detail.posts.page * 20 < detail.posts.total && <Link href={pageHref('postPage', detail.posts.page + 1)}>{t('next')}</Link>}
        </div>
      </section>
      <section>
        <h2>
          {t('commentsByAuthor')} ({detail.comments.total})
        </h2>
        {detail.comments.items.length === 0 && <p>{t('unknown')}</p>}
        {detail.comments.items.map((comment) => (
          <article className="social-card" key={comment.id}>
            <Link href={`/posts/${comment.post_id}`}>{comment.content?.slice(0, 160) || comment.external_comment_id}</Link>
            <p>
              {comment.group_name || t('group')} · {comment.published_at || t('unknown')}
            </p>
          </article>
        ))}
        <div className="social-pagination">
          {detail.comments.page > 1 && <Link href={pageHref('commentPage', detail.comments.page - 1)}>{t('previous')}</Link>}
          {detail.comments.page * 20 < detail.comments.total && (
            <Link href={pageHref('commentPage', detail.comments.page + 1)}>{t('next')}</Link>
          )}
        </div>
      </section>
    </div>
  );
}
