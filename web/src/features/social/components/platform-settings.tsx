'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/client/api';
import type { SocialPlatform } from '../types';

export function PlatformSettings({ platforms }: { platforms: SocialPlatform[] }) {
  const t = useTranslations('social');
  const common = useTranslations('common');
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function save(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    setPending(true);
    setError(false);
    const values = new FormData(event.currentTarget);
    try {
      await api(id ? `/social/platforms/${id}` : '/social/platforms', {
        method: id ? 'PATCH' : 'POST',
        body: JSON.stringify({ code: String(values.get('code')), name: String(values.get('name')), active: values.get('active') === 'on' })
      });
      if (!id) event.currentTarget.reset();
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <section className="social-card">
        <h2>{t('createPlatform')}</h2>
        <form className="social-form" onSubmit={(event) => void save(event)}>
          <label>
            {t('code')}
            <input name="code" required pattern="[a-z][a-z0-9_-]+" />
          </label>
          <label>
            {t('name')}
            <input name="name" required />
          </label>
          <label>
            <input name="active" type="checkbox" defaultChecked />
            {t('enable')}
          </label>
          <button disabled={pending}>{t('createPlatform')}</button>
        </form>
      </section>
      {error && <p role="alert">{t('error')}</p>}
      <div className="social-list">
        {platforms.map((platform) => (
          <article className="social-card" key={platform.id}>
            <h2>{platform.name}</h2>
            <p>
              {platform.code} · {platform.active ? t('enable') : t('disable')} ·{' '}
              {platform.code !== 'facebook' ? t('apiUnsupported') : 'Fixture API'}
            </p>
            <details>
              <summary>{t('editPlatform')}</summary>
              <form className="social-form" onSubmit={(event) => void save(event, platform.id)}>
                <label>
                  {t('code')}
                  <input name="code" defaultValue={platform.code} required />
                </label>
                <label>
                  {t('name')}
                  <input name="name" defaultValue={platform.name} required />
                </label>
                <label>
                  <input name="active" type="checkbox" defaultChecked={Boolean(platform.active)} />
                  {t('enable')}
                </label>
                <button disabled={pending}>{common('save')}</button>
              </form>
            </details>
          </article>
        ))}
      </div>
    </>
  );
}
