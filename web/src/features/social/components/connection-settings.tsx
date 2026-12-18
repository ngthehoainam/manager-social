'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { api } from '@/lib/client/api';
import type { SocialConnection, SocialPlatform } from '../types';
import { Button } from '@/components/ui/button';
import { ErrorNotice } from '@/components/ui/feedback';

export function ConnectionSettings({ connections, platforms }: { connections: SocialConnection[]; platforms: SocialPlatform[] }) {
  const t = useTranslations('social');
  const common = useTranslations('common');
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [grantToken, setGrantToken] = useState<string | null>(null);
  async function save(event: React.FormEvent<HTMLFormElement>, connection?: SocialConnection) {
    event.preventDefault();
    setPending(true);
    setError(false);
    const form = event.currentTarget;
    const values = new FormData(form);
    const secret = String(values.get('secret') || '');
    const expires = String(values.get('expiresAt') || '');
    const input = {
      platformId: connection?.platformId ?? String(values.get('platformId') ?? ''),
      connectorType: 'fixture',
      displayName: String(values.get('displayName')),
      sourceBaseUrl: String(values.get('sourceBaseUrl')),
      allowedScopes: values.getAll('scope').map(String),
      secretLabel: String(values.get('secretLabel') || ''),
      expiresAt: expires ? Math.floor(new Date(expires).getTime() / 1000) : null,
      active: values.get('active') === 'on',
      ...(secret ? { secret } : {})
    };
    try {
      await api(connection ? `/social/connections/${connection.id}` : '/social/connections', {
        method: connection ? 'PATCH' : 'POST',
        body: JSON.stringify(input)
      });
      if (!connection) form.reset();
      toast.success(t('saved'));
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  async function revoke(id: string) {
    setPending(true);
    setError(false);
    try {
      await api(`/social/connections/${id}/revoke`, { method: 'POST' });
      toast.success(t('revoked'));
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  async function grant(event: React.FormEvent<HTMLFormElement>, connectionId: string) {
    event.preventDefault();
    setPending(true);
    setError(false);
    setGrantToken(null);
    const values = new FormData(event.currentTarget);
    try {
      const response = await api<{ data: { token: string } }>('/social/desktop-grants', {
        method: 'POST',
        body: JSON.stringify({
          connectionId,
          scopes: values.getAll('grantScope').map(String),
          expiresAt: Math.floor(Date.now() / 1000) + 86400
        })
      });
      setGrantToken(response.data.token);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  function fields(connection?: SocialConnection) {
    return (
      <>
        <label>
          {t('platform')}
          <select name="platformId" defaultValue={connection?.platformId ?? ''} required disabled={Boolean(connection)}>
            <option value="">{t('all')}</option>
            {platforms
              .filter((p) => p.active && p.code === 'facebook')
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {t('name')}
          <input name="displayName" defaultValue={connection?.displayName ?? ''} required />
        </label>
        <label>
          {t('sourceBaseUrl')}
          <input name="sourceBaseUrl" type="url" defaultValue={connection?.sourceBaseUrl ?? ''} required />
        </label>
        <fieldset className="social-checkbox-group">
          <legend>{t('scopes')}</legend>
          <label>
            <input
              name="scope"
              type="checkbox"
              value="posts:read"
              defaultChecked={!connection || connection.allowedScopes.includes('posts:read')}
            />
            posts:read
          </label>
          <label>
            <input
              name="scope"
              type="checkbox"
              value="comments:read"
              defaultChecked={connection?.allowedScopes.includes('comments:read')}
            />
            comments:read
          </label>
        </fieldset>
        <label>
          {t('secret')}
          <input name="secret" type="password" required={!connection} autoComplete="off" />
        </label>
        <label>
          {t('secretLabel')}
          <input name="secretLabel" defaultValue={connection?.secretLabel ?? ''} />
        </label>
        <label>
          {t('expiresAt')}
          <input
            name="expiresAt"
            type="datetime-local"
            defaultValue={connection?.expiresAt ? new Date(connection.expiresAt * 1000).toISOString().slice(0, 16) : ''}
          />
        </label>
        <label>
          <input name="active" type="checkbox" defaultChecked={connection?.active ?? true} />
          {common('active')}
        </label>
      </>
    );
  }
  return (
    <>
      <section className="social-card">
        <h2>{t('createConnection')}</h2>
        <form className="social-form" onSubmit={(event) => void save(event)}>
          {fields()}
          <Button type="submit" disabled={pending}>
            {t(pending ? 'loading' : 'createConnection')}
          </Button>
        </form>
      </section>
      {grantToken && (
        <aside className="social-card" role="status">
          <strong>{t('grantToken')}</strong>
          <code className="social-token">{grantToken}</code>
          <Button variant="outline" onClick={() => setGrantToken(null)}>
            {t('closeGrant')}
          </Button>
        </aside>
      )}
      <ErrorNotice>{error && t('error')}</ErrorNotice>
      <div className="social-list">
        {connections.length === 0 && (
          <p className="social-card" role="status">
            {t('noConnections')}
          </p>
        )}
        {connections.map((connection) => (
          <article className="social-card" key={connection.id}>
            <h2>{connection.displayName}</h2>
            <p>
              {platforms.find((p) => p.id === connection.platformId)?.name} · {connection.active ? common('active') : common('inactive')} ·{' '}
              {connection.allowedScopes.join(', ')}
            </p>
            <p>
              {connection.sourceBaseUrl} · {connection.secretLabel || t('secret')}
            </p>
            {!connection.revokedAt && (
              <>
                <details>
                  <summary>{t('editConnection')}</summary>
                  <form className="social-form" onSubmit={(event) => void save(event, connection)}>
                    {fields(connection)}
                    <Button type="submit" disabled={pending}>
                      {common('save')}
                    </Button>
                  </form>
                </details>
                <form onSubmit={(event) => void grant(event, connection.id)}>
                  <fieldset className="social-checkbox-group">
                    <legend>{t('grantScopes')}</legend>
                    <label>
                      <input type="checkbox" name="grantScope" value="source:read" defaultChecked /> source:read
                    </label>
                    <label>
                      <input type="checkbox" name="grantScope" value="import:write" defaultChecked /> import:write
                    </label>
                  </fieldset>
                  <Button type="submit" variant="outline" disabled={pending}>
                    {t('createGrant')}
                  </Button>
                </form>
                <Button variant="destructive" disabled={pending} onClick={() => void revoke(connection.id)}>
                  {t('revoke')}
                </Button>
              </>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
