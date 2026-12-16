'use client';

import { useState } from 'react';
import { ExternalLink, LoaderCircle, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { api, ApiRequestError } from '@/lib/client/api';

export function ExportPostsButton({ query, disabled }: { query: string; disabled: boolean }) {
  const t = useTranslations('social');
  const [pending, setPending] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  async function exportPosts() {
    setPending(true);
    setUrl('');
    setError('');
    try {
      const response = await api<{ data: { url: string } }>(`/social/posts/export?${query}`, { method: 'POST' });
      setUrl(response.data.url);
    } catch (error) {
      const code = error instanceof ApiRequestError ? error.code : '';
      setError(
        t(
          {
            SHEET_NOT_CONFIGURED: 'exportNotConfigured',
            SHEET_EXPORT_LIMIT: 'exportLimit',
            SHEET_EXPORT_EMPTY: 'noPosts'
          }[code] ?? 'exportFailed'
        )
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" disabled={disabled || pending} onClick={() => void exportPosts()}>
        {pending ? <LoaderCircle className="animate-spin" /> : <Upload />}
        {t(pending ? 'exportingPosts' : 'exportPosts')}
      </Button>
      <span role="status">
        {url && (
          <Button asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              {t('openExportedSheet')}
            </a>
          </Button>
        )}
      </span>
      {error && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
