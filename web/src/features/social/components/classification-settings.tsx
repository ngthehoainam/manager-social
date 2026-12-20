'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { api, ApiRequestError } from '@/lib/client/api';
import type { SocialCategory, SocialGroup, SocialPlatform } from '../types';
import { Button } from '@/components/ui/button';

type Item = SocialCategory | SocialGroup;
export function ClassificationSettings({
  kind,
  items,
  platforms
}: {
  kind: 'groups' | 'categories';
  items: Item[];
  platforms: SocialPlatform[];
}) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [platformId, setPlatformId] = useState('');
  const [pending, setPending] = useState(false);
  const label = kind === 'groups' ? 'nhóm' : 'danh mục';
  async function save(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    setPending(true);
    setError('');
    const form = event.currentTarget;
    const values = new FormData(form);
    const body =
      kind === 'groups' && !id
        ? { name: values.get('name'), externalId: values.get('externalId') || null, platformId: values.get('platformId') }
        : { name: values.get('name') };
    try {
      await api(`/social/${kind}${id ? `/${id}` : ''}`, { method: id ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      if (!id) form.reset();
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiRequestError && cause.status === 409
          ? kind === 'groups'
            ? 'ID nguồn đã tồn tại trên nền tảng này.'
            : 'Tên danh mục đã tồn tại.'
          : 'Không lưu được dữ liệu. Hãy thử lại.'
      );
    } finally {
      setPending(false);
    }
  }
  async function remove(id: string) {
    if (!window.confirm(`Xóa ${label} này? ${kind === 'groups' ? 'Dữ liệu nhập sau này có thể tạo lại nhóm theo ID nguồn.' : ''}`)) return;
    setPending(true);
    setError('');
    try {
      await api(`/social/${kind}/${id}/delete`, { method: 'POST' });
      router.refresh();
    } catch {
      setError(`Không thể xóa ${label}. Hãy bỏ liên kết với hồ sơ và bài viết trước.`);
    } finally {
      setPending(false);
    }
  }
  const visible = kind === 'groups' && platformId ? items.filter((item) => (item as SocialGroup).platform_id === platformId) : items;
  return (
    <div className="grid gap-4">
      <section className="social-card">
        <h2>Thêm {label}</h2>
        <form className="social-form" onSubmit={(event) => void save(event)}>
          {kind === 'groups' && (
            <label>
              Nền tảng
              <select name="platformId" required>
                <option value="">Chọn nền tảng</option>
                {platforms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Tên
            <input name="name" maxLength={kind === 'groups' ? 500 : 120} required />
          </label>
          {kind === 'groups' && (
            <label>
              ID nguồn
              <input name="externalId" maxLength={256} />
            </label>
          )}
          <Button disabled={pending}>Thêm {label}</Button>
        </form>
      </section>
      {kind === 'groups' && (
        <label className="social-card">
          Lọc theo nền tảng
          <select value={platformId} onChange={(event) => setPlatformId(event.target.value)}>
            <option value="">Tất cả</option>
            {platforms.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {visible.length === 0 && <p className="social-card">Chưa có {label}.</p>}
      {visible.map((item) => (
        <article className="social-card" key={item.id}>
          <h2>{item.name}</h2>
          {'platform_id' in item && (
            <p>
              {platforms.find((p) => p.id === item.platform_id)?.name} · {item.external_id || 'Không có ID nguồn'}
            </p>
          )}
          <details>
            <summary>Sửa tên</summary>
            <form className="social-form" onSubmit={(event) => void save(event, item.id)}>
              <label>
                Tên
                <input name="name" defaultValue={item.name} required />
              </label>
              <Button disabled={pending}>Lưu</Button>
            </form>
          </details>
          <Button type="button" variant="outline" disabled={pending} onClick={() => void remove(item.id)}>
            Xóa
          </Button>
        </article>
      ))}
    </div>
  );
}
