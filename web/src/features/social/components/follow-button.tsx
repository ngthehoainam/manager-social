'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/client/api';
import { Button } from '@/components/ui/button';

export function FollowButton({ id, followed }: { id: string; followed: boolean }) {
  const t = useTranslations('social');
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function toggle() {
    setPending(true);
    setError(false);
    try {
      await api(`/social/posts/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ isFollow: !followed }) });
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <span>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => void toggle()}>
        {t(followed ? 'unfollow' : 'follow')}
      </Button>
      {error && <small role="alert">{t('error')}</small>}
    </span>
  );
}
