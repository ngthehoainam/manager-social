import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { requireUser } from '@/lib/server/session';
import { socialGet } from '@/features/social/server';
import { FollowButton } from '@/features/social/components/follow-button';
import { ClassificationForm } from '@/features/social/components/classification-form';
import type { SocialCategory, SocialComment, SocialGroup, SocialPost } from '@/features/social/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ExternalLink, MessageCircle, TrendingUp } from 'lucide-react';

type Observation = {
  id: string;
  observed_at: string | null;
  interactions: number | null;
  likes: number | null;
  shares: number | null;
  comments_reported: number | null;
  views: number | null;
};

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if ((await requireUser(locale)).role !== 'super_admin') notFound();
  const t = await getTranslations('social');
  const [detail, categories] = await Promise.all([
    socialGet<{ post: SocialPost; observations: Observation[]; comments: SocialComment[] }>(`/posts/${encodeURIComponent(id)}`),
    socialGet<SocialCategory[]>('/categories')
  ]);
  const post = detail.post;
  const groups = await socialGet<SocialGroup[]>(`/groups?platformId=${encodeURIComponent(post.platform_id)}`);
  const authorName = post.author_name || post.source_author_name || t('unlinked');
  const published = post.published_at
    ? post.published_precision === 'date'
      ? post.published_at
      : new Date(post.published_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
    : t('unknown');
  const initials = authorName.trim().slice(0, 1).toUpperCase();
  function commentTree(parentId: string | null, visited: Set<string>): React.ReactNode {
    return detail.comments
      .filter((comment) => comment.parent_comment_id === parentId && !visited.has(comment.id))
      .map((comment) => {
        const next = new Set(visited);
        next.add(comment.id);
        return (
          <li key={comment.id} className="social-comment">
            <span className="social-comment-avatar" aria-hidden="true">
              {(comment.author_name || comment.source_author_name || '?').slice(0, 1).toUpperCase()}
            </span>
            <div className="social-comment-body">
              <p className="social-comment-author">
                {comment.author_id ? (
                  <Link href={`/authors/${comment.author_id}`}>{comment.author_name || comment.source_author_name || t('author')}</Link>
                ) : (
                  comment.source_author_name || t('unlinked')
                )}
              </p>
              <p className="social-comment-text">{comment.content || t('unknown')}</p>
              <small>{comment.published_at || t('unknown')}</small>
              {comment.source_url && (
                <p>
                  <a href={comment.source_url} target="_blank" rel="noreferrer">
                    {t('sourceLink')}
                  </a>
                </p>
              )}
              {detail.comments.some((child) => child.parent_comment_id === comment.id) && <ul>{commentTree(comment.id, next)}</ul>}
            </div>
          </li>
        );
      });
  }
  return (
    <div className="social-detail social-post-detail">
      <Link className="social-back-link" href="/posts">
        <ArrowLeft size={16} /> {t('post')}
      </Link>
      <Card className="social-post-card">
        <div className="social-post-header">
          <div className="social-post-author">
            <span className="social-post-avatar" aria-hidden="true">
              {initials}
            </span>
            <div>
              <p className="social-post-author-name">
                {post.author_id ? <Link href={`/authors/${post.author_id}`}>{authorName}</Link> : authorName}
              </p>
              <p className="social-post-meta">
                {post.platform_name}
                {post.group_name ? ` · ${post.group_name}` : ''} · {published}
              </p>
            </div>
          </div>
          <FollowButton id={id} followed={Boolean(post.is_follow)} />
        </div>
        <div className="social-post-content">
          <Badge variant="secondary">{post.platform_name}</Badge>
          <h1>{t('post')}</h1>
          <p>{post.content || t('unknown')}</p>
        </div>
        <div className="social-post-footer">
          <span>
            <TrendingUp size={16} /> {t('interactions')}: <strong>{post.interactions ?? t('unknown')}</strong>
          </span>
          <span>
            <MessageCircle size={16} /> {t('importedComments')}: <strong>{post.comments_imported}</strong>
          </span>
          <span>
            {t('sourceComments')}: <strong>{post.comments_reported ?? t('unknown')}</strong>
          </span>
          {post.source_url && (
            <a href={post.source_url} target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> {t('sourceLink')}
            </a>
          )}
        </div>
      </Card>
      <ClassificationForm
        kind="posts"
        id={id}
        groupId={post.group_id}
        categoryId={post.category_id}
        groups={groups}
        categories={categories}
      />
      <Card className="social-discussion-card" id="comments">
        <div className="social-section-heading">
          <div>
            <h2>{t('comments')}</h2>
            <p>
              {post.comments_imported} {t('importedComments').toLowerCase()}
            </p>
          </div>
        </div>
        {detail.comments.length === 0 ? (
          <p className="social-empty">{t('unknown')}</p>
        ) : (
          <ul className="social-comments">{commentTree(null, new Set())}</ul>
        )}
      </Card>
      <details className="social-history-card">
        <summary>{t('history')}</summary>
        {detail.observations.length === 0 ? (
          <p className="social-empty">{t('unknown')}</p>
        ) : (
          <div className="social-table-scroll" role="region" aria-label={t('history')} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>{t('observedAt')}</th>
                  <th>{t('interactions')}</th>
                  <th>{t('sourceComments')}</th>
                </tr>
              </thead>
              <tbody>
                {detail.observations.map((item) => (
                  <tr key={item.id}>
                    <td>{item.observed_at || t('unknown')}</td>
                    <td>{item.interactions ?? t('unknown')}</td>
                    <td>{item.comments_reported ?? t('unknown')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}
