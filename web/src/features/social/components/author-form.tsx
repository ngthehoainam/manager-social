'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/client/api';
import type { SocialAuthor, SocialPlatform } from '../types';

export function AuthorForm({ platforms, author }: { platforms: SocialPlatform[]; author?: SocialAuthor }) {
  const t = useTranslations('social');
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(false);
    const values = new FormData(event.currentTarget);
    const input = {
      platformId: String(values.get('platformId')),
      displayName: String(values.get('displayName') || '') || null,
      externalId: String(values.get('externalId') || '') || null,
      identityNamespace: String(values.get('identityNamespace') || '') || null,
      profileUrl: String(values.get('profileUrl') || '') || null,
      notes: String(values.get('notes') || '') || null,
      identityEvidence: String(values.get('identityEvidence') || '') || null
    };
    try {
      const response = await api<{ data: SocialAuthor }>(author ? `/social/authors/${author.id}` : '/social/authors', {
        method: author ? 'PATCH' : 'POST',
        body: JSON.stringify(input)
      });
      if (!author) router.push(`/authors/${response.data.id}`);
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <form onSubmit={(event) => void save(event)} className="social-form">
      <label>
        {t('platform')}
        <select name="platformId" defaultValue={author?.platform_id ?? ''} required disabled={Boolean(author)}>
          <option value="">{t('all')}</option>
          {platforms.map((platform) => (
            <option key={platform.id} value={platform.id}>
              {platform.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('displayName')}
        <input name="displayName" defaultValue={author?.display_name ?? ''} />
      </label>
      <label>
        {t('externalId')}
        <input name="externalId" defaultValue={author?.external_id ?? ''} />
      </label>
      <label>
        {t('identityNamespace')}
        <input name="identityNamespace" defaultValue={author?.identity_namespace ?? ''} />
      </label>
      <label>
        {t('profileUrl')}
        <input name="profileUrl" type="url" defaultValue={author?.profile_url ?? ''} />
      </label>
      <label>
        {t('identityEvidence')}
        <input name="identityEvidence" defaultValue={author?.identity_evidence ?? ''} />
      </label>
      <label>
        {t('notes')}
        <textarea name="notes" defaultValue={author?.notes ?? ''} />
      </label>
      <button type="submit" disabled={pending}>
        {t(author ? 'editAuthor' : 'addAuthor')}
      </button>
      {error && <p role="alert">{t('error')}</p>}
    </form>
  );
}
