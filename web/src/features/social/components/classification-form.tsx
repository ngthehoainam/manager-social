'use client';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/client/api';
import type { SocialCategory, SocialGroup } from '../types';
import { Button } from '@/components/ui/button';

export function ClassificationForm({
  kind,
  id,
  groupId,
  categoryId,
  groups,
  categories
}: {
  kind: 'posts' | 'authors';
  id: string;
  groupId: string | null;
  categoryId: string | null;
  groups: SocialGroup[];
  categories: SocialCategory[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      await api(`/social/${kind}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          groupId: values.get('groupId') || null,
          categoryId: values.get('categoryId') || null
        })
      });
      router.refresh();
    } catch {
      setError('Không thể lưu phân loại. Hãy kiểm tra nhóm và danh mục còn tồn tại.');
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="social-card">
      <h2>Phân loại</h2>
      <form className="social-form" onSubmit={(event) => void save(event)}>
        <label>
          Nhóm
          <select name="groupId" defaultValue={groupId ?? ''}>
            <option value="">Chưa gán</option>
            {groups.map((group) => (
              <option value={group.id} key={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Danh mục
          <select name="categoryId" defaultValue={categoryId ?? ''}>
            <option value="">Chưa gán</option>
            {categories.map((category) => (
              <option value={category.id} key={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <Button disabled={pending}>Lưu phân loại</Button>
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
