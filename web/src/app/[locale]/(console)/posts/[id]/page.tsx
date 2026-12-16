import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { requireUser } from '@/lib/server/session';
import { socialGet } from '@/features/social/server';
import { FollowButton } from '@/features/social/components/follow-button';
import type { SocialComment, SocialPost } from '@/features/social/types';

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
  const detail = await socialGet<{ post: SocialPost; observations: Observation[]; comments: SocialComment[] }>(
    `/posts/${encodeURIComponent(id)}`
  );
  function commentTree(parentId: string | null, visited: Set<string>): React.ReactNode {
    return detail.comments
      .filter((comment) => comment.parent_comment_id === parentId && !visited.has(comment.id))
      .map((comment) => {
        const next = new Set(visited);
        next.add(comment.id);
        return (
          <li key={comment.id} className="social-comment">
            <p>{comment.content || t('unknown')}</p>
            <small>
              {comment.published_at || t('unknown')} ·{' '}
              {comment.author_id ? (
                <Link href={`/authors/${comment.author_id}`}>{comment.author_name || comment.source_author_name || t('author')}</Link>
              ) : (
                comment.source_author_name || t('unlinked')
              )}
            </small>
            {comment.source_url && (
              <p>
                <a href={comment.source_url} target="_blank" rel="noreferrer">
                  {t('sourceLink')}
                </a>
              </p>
            )}
            {detail.comments.some((child) => child.parent_comment_id === comment.id) && <ul>{commentTree(comment.id, next)}</ul>}
          </li>
        );
      });
  }
  return (
    <div className="social-detail">
      <Link href="/posts">← {t('post')}</Link>
      <div className="social-card-heading">
        <h1>{detail.post.content?.slice(0, 140) || detail.post.external_post_id}</h1>
        <FollowButton id={id} followed={Boolean(detail.post.is_follow)} />
      </div>
      <p>
        {detail.post.platform_name}
        {detail.post.group_name ? ` · ${detail.post.group_name}` : ''} · {detail.post.published_at || t('unknown')}
      </p>
      {detail.post.source_url && (
        <p>
          <a href={detail.post.source_url} target="_blank" rel="noreferrer">
            {t('sourceLink')}
          </a>
        </p>
      )}
      <p>
        {t('author')}:{' '}
        {detail.post.author_id ? (
          <Link href={`/authors/${detail.post.author_id}`}>{detail.post.author_name || detail.post.source_author_name || t('author')}</Link>
        ) : (
          detail.post.source_author_name || t('unlinked')
        )}
      </p>
      <div className="social-metrics">
        <span>
          {t('interactions')}: <strong>{detail.post.interactions ?? t('unknown')}</strong>
        </span>
        <span>
          {t('sourceComments')}: <strong>{detail.post.comments_reported ?? t('unknown')}</strong>
        </span>
        <span>
          {t('importedComments')}: <strong>{detail.post.comments_imported}</strong>
        </span>
      </div>
      <h2>{t('history')}</h2>
      {detail.observations.length === 0 ? (
        <p>{t('unknown')}</p>
      ) : (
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
      )}
      <h2>{t('comments')}</h2>
      {detail.comments.length === 0 ? <p>{t('unknown')}</p> : <ul className="social-comments">{commentTree(null, new Set())}</ul>}
    </div>
  );
}
