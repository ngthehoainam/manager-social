'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { parseSocialCsv, type CsvEntry, type CsvIssue } from '@manager-social/shared';
import { api } from '@/lib/client/api';
import type { SocialGroup, SocialPlatform } from '../types';

type PreviewRow = { sourceRow: number; status: string; reasonCode?: string };
type Preview = { batchId: string; rows: PreviewRow[] };
type ImportTotals = Record<'created' | 'updated' | 'duplicate' | 'conflict' | 'error', number>;
type ImportRow = { source_row: number; status: string; reason_code: string | null };

function chunks(entries: CsvEntry[], platformId: string) {
  const encoder = new TextEncoder();
  const batches: CsvEntry[][] = [];
  const issues: CsvIssue[] = [];
  const fits = (entries: CsvEntry[]) =>
    entries.length <= 100 && encoder.encode(JSON.stringify({ platformId, entries })).byteLength <= 60 * 1024;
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
  const [error, setError] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [issues, setIssues] = useState<CsvIssue[]>([]);
  const [result, setResult] = useState<{ totals: ImportTotals; rows: ImportRow[] } | null>(null);
  async function preview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setPreviews([]);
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
      const groupId = String(values.get('groupId') || '') || undefined;
      const parsed = parseSocialCsv(text, String(values.get('timezone') || 'Asia/Bangkok'), groupId);
      const split = chunks(parsed.entries, platformId);
      setIssues([...parsed.issues, ...split.issues].sort((a, b) => a.sourceRow - b.sourceRow));
      const response: Preview[] = [];
      for (const entries of split.batches) {
        const item = await api<{ data: Preview }>('/social/import-previews', {
          method: 'POST',
          body: JSON.stringify({ platformId, entries })
        });
        response.push(item.data);
      }
      setPreviews(response);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setPending(false);
    }
  }
  async function confirm() {
    setPending(true);
    setError(null);
    const totals: ImportTotals = { created: 0, updated: 0, duplicate: 0, conflict: 0, error: issues.length };
    const rows: ImportRow[] = [];
    try {
      for (const preview of previews) {
        const response = await api<{ data: { totals: ImportTotals; rows: ImportRow[] } }>(
          `/social/import-previews/${preview.batchId}/confirm`,
          {
            method: 'POST'
          }
        );
        for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += response.data.totals[key];
        rows.push(...response.data.rows);
      }
      setResult({ totals, rows });
      setPreviews([]);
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
        <form className="social-form" onSubmit={(event) => void preview(event)}>
          <label>
            {t('platform')}
            <select name="platformId" required>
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
          <label>
            {t('group')}
            <select name="groupId">
              <option value="">{t('all')}</option>
              {groups.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('sourceTimezone')}
            <input name="timezone" defaultValue="Asia/Bangkok" required />
          </label>
          <label>
            {t('csvFile')}
            <input name="file" type="file" accept=".csv,text/csv" required />
          </label>
          <button disabled={pending}>{pending ? t('loading') : t('preview')}</button>
        </form>
      </section>
      {error && <p role="alert">{error}</p>}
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
      {previews.length > 0 && (
        <section className="social-card">
          <h2>{t('preview')}</h2>
          <p>
            {previews.reduce((sum, item) => sum + item.rows.length, 0)} {t('sourceRow').toLowerCase()}
          </p>
          <div className="social-preview-rows">
            {previews
              .flatMap((item) => item.rows)
              .map((row) => (
                <p key={row.sourceRow}>
                  {t('sourceRow')} {row.sourceRow}: {row.status} {row.reasonCode || ''}
                </p>
              ))}
          </div>
          <button disabled={pending} onClick={() => void confirm()}>
            {t('confirm')}
          </button>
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
