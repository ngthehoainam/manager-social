'use client';
import { useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createUserSchema, updateUserSchema } from '@manager-social/shared';
import type { Role } from '@manager-social/shared';
import type { User } from '../users.types';
import { Button } from '@/components/ui/button';
import { FormField, Input } from '@/components/ui/form-field';
import { NativeSelect } from '@/components/ui/native-select';

export interface UserFormValues {
  email: string;
  name: string;
  role: Role;
}

// `user` present = edit mode: the email is fixed and active state is changed from the row menu.
export function UserForm({
  user,
  saving,
  onSubmit,
  onCancel
}: {
  user?: User;
  saving: boolean;
  onSubmit: (input: UserFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations();
  const [role, setRole] = useState<Role>(user?.role ?? 'branch_manager');
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const raw = {
      email: String(form.get('email') ?? user?.email ?? ''),
      name: form.get('name'),
      role
    };
    const result = user ? updateUserSchema.safeParse({ ...raw, active: Boolean(user.active) }) : createUserSchema.safeParse(raw);
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map((issue) => [String(issue.path[0]), true])));
      return;
    }
    setErrors({});
    await onSubmit({ email: raw.email, name: result.data.name, role: result.data.role });
  }
  return (
    <form className="editor-form" onSubmit={submit} aria-busy={saving}>
      <p className="field-hint">{t('ui.requiredHint')}</p>
      <fieldset disabled={saving} className="form-grid form-grid-single">
        <FormField label={t('users.name')} required error={errors.name ? t('ui.fieldInvalid') : undefined}>
          <Input name="name" required maxLength={120} defaultValue={user?.name} />
        </FormField>
        <FormField label={t('users.email')} required error={errors.email ? t('ui.fieldInvalid') : undefined}>
          <Input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="off"
            defaultValue={user?.email}
            disabled={Boolean(user)}
          />
        </FormField>
        <FormField label={t('users.role')} required>
          <NativeSelect name="role" value={role} onChange={(event) => setRole(event.target.value as Role)}>
            <option value="branch_manager">{t('ui.branchManager')}</option>
            <option value="super_admin">{t('ui.superAdmin')}</option>
          </NativeSelect>
        </FormField>
      </fieldset>
      <div className="form-actions">
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
          {t(saving ? 'common.loading' : 'common.save')}
        </Button>
      </div>
    </form>
  );
}
