'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { parseSocialCsv, type CsvEntry, type CsvIssue } from '@manager-social/shared';
import { api } from '@/lib/client/api';
import type { SocialGroup, SocialPlatform } from '../types';
import { Button } from '@/components/ui/button';
import { ErrorNotice } from '@/components/ui/feedback';

type ImportTotals = Record<'created' | 'updated' | 'duplicate' | 'conflict' | 'error', number>;
type ImportRow = { source_row: number; status: string; reason_code: string | null };

function chunks(entries: CsvEntry[], platformId: string, importType: 'post' | 'comment', targetPostId?: string) {
  const encoder = new TextEncoder();
  const batches: CsvEntry[][] = [];
  const issues: CsvIssue[] = [];
  const fits = (entries: CsvEntry[]) =>
    entries.length <= 100 && encoder.encode(JSON.stringify({ platformId, importType, targetPostId, entries })).byteLength <= 60 * 1024;
  let current: CsvEntry[] = [];
  for (const entry of entries) {
    if (!fits([entry])) {
      issues.push({ sourceRow: entry.sourceRow, reasonCode: 'ROW_TOO_LARGE' });
      continue;
    }
    const candidate = [...current, entry];
    if (!fits(candidate)) {
      batches.push(current);
      current = [entry];
    } else current = candidate;
  }
  if (current.length) batches.push(current);
  return { batches, issues };
}

export function CsvImport({ platforms, groups }: { platforms: SocialPlatform[]; groups: SocialGroup[] }) {
  const t = useTranslations('social');
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [importType, setImportType] = useState<'post' | 'comment'>('post');
  const [platformId, setPlatformId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<CsvIssue[]>([]);
  const [result, setResult] = useState<{ totals: ImportTotals; rows: ImportRow[] } | null>(null);
  async function importFile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setIssues([]);
    setResult(null);
    const values = new FormData(event.currentTarget);
    const file = values.get('file');
    if (!(file instanceof File)) {
      setPending(false);
      return;
    }
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      const platformId = String(values.get('platformId'));
      const targetPostId = importType === 'comment' ? String(values.get('targetPostId') || '').trim() : undefined;
      const parsed = parseSocialCsv(
        text,
        String(values.get('timezone') || 'Asia/Bangkok'),
        String(values.get('groupId') || '') || undefined
      );
      if (parsed.type !== importType) throw new Error(t('csvTypeMismatch'));
      const split = chunks(parsed.entries, platformId, importType, targetPostId);
      setIssues([...parsed.issues, ...split.issues].sort((a, b) => a.sourceRow - b.sourceRow));
      const totals: ImportTotals = { created: 0, updated: 0, duplicate: 0, conflict: 0, error: parsed.issues.length + split.issues.length };
      const rows: ImportRow[] = [];
      for (const entries of split.batches) {
        const item = await api<{ data: { totals: ImportTotals; rows: ImportRow[] } }>('/social/import-direct', {
          method: 'POST',
          body: JSON.stringify({ platformId, importType, targetPostId, entries })
        });
        for (const key of Object.keys(totals) as (keyof ImportTotals)[]) totals[key] += item.data.totals[key];
        rows.push(...item.data.rows);
        setResult({ totals: { ...totals }, rows: [...rows] });
      }
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <section className="social-card">
        <form className="social-form" onSubmit={(event) => void importFile(event)}>
          <label>
            {t('platform')}
            <select name="platformId" required value={platformId} onChange={(event) => setPlatformId(event.target.value)}>
              <option value="">{t('all')}</option>
              {platforms
                .filter((p) => p.active)
                .map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          {importType === 'post' && (
            <label>
              Nhóm
              <select name="groupId">
                <option value="">Theo dữ liệu nguồn</option>
                {groups
                  .filter((group) => group.platform_id === platformId)
                  .map((group) => (
                    <option value={group.id} key={group.id}>
                      {group.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label>
            {t('importType')}
            <select value={importType} onChange={(event) => setImportType(event.target.value as 'post' | 'comment')}>
              <option value="post">{t('postImportType')}</option>
              <option value="comment">{t('commentImportType')}</option>
            </select>
          </label>
          {importType === 'comment' && (
            <label>
              {t('targetPostId')}
              <input name="targetPostId" required placeholder={t('targetPostIdPlaceholder')} />
            </label>
          )}
          <label>
            {t('sourceTimezone')}
            <input name="timezone" defaultValue="Asia/Bangkok" required />
          </label>
          <label>
            {t('csvFile')}
            <input name="file" type="file" accept=".csv,text/csv" required />
          </label>
          <Button type="submit" disabled={pending}>
            {pending ? t('loading') : 'Nhập CSV'}
          </Button>
        </form>
      </section>
      <ErrorNotice>{error}</ErrorNotice>
      {issues.length > 0 && (
        <section className="social-card">
          <h2>
            {t('error')} ({issues.length})
          </h2>
          {issues.map((issue) => (
            <p key={issue.sourceRow}>
              {t('sourceRow')} {issue.sourceRow}: {issue.reasonCode}
            </p>
          ))}
        </section>
      )}
      {result && (
        <section className="social-card" role="status">
          <p>
            {t('created')}: {result.totals.created} · {t('updated')}: {result.totals.updated} · {t('duplicate')}: {result.totals.duplicate}{' '}
            · {t('conflict')}: {result.totals.conflict} · {t('error')}: {result.totals.error}
          </p>
          <div className="social-preview-rows">
            {result.rows.map((row) => (
              <p key={row.source_row}>
                {t('sourceRow')} {row.source_row}: {row.status} {row.reason_code || ''}
              </p>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
