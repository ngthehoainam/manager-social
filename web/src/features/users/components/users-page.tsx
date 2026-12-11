'use client';
import { useState } from 'react';
import { Ban, KeyRound, LogOut, MoreHorizontal, Pencil, Plus, ShieldCheck, UserCheck } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createUser, getUsers, resetUserPassword, revokeUserSessions, updateUser } from '../users.api';
import type { TemporaryPasswordResult, User } from '../users.types';
import { UserForm } from './user-form';
import type { UserFormValues } from './user-form';
import { TempPasswordDialog } from './temp-password-dialog';
import { useApiQuery } from '@/lib/client/use-api-query';
import { matchesSearch } from '@/lib/search';
import { userErrorKey } from '@/lib/client/errors';
import type { UiErrorKey } from '@/lib/client/errors';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import type { TableColumn } from '@/components/ui/data-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { ErrorNotice, LoadingState } from '@/components/ui/feedback';
import { FormDialog } from '@/components/ui/form-dialog';
import { ListToolbar } from '@/components/ui/list-toolbar';
import { PageHeading } from '@/components/ui/page-heading';

type Editor = { mode: 'create' } | { mode: 'edit'; user: User };
type Confirm = { kind: 'reset' | 'revoke' | 'deactivate' | 'activate'; user: User };

export function UsersPage({ currentUserId }: { currentUserId: string }) {
  const t = useTranslations();
  const format = useFormatter();
  const users = useApiQuery(getUsers);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [secret, setSecret] = useState<TemporaryPasswordResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<UiErrorKey | null>(null);

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await action();
      users.reload();
      return true;
    } catch (cause) {
      setError(userErrorKey(cause));
      return false;
    } finally {
      setSaving(false);
    }
  }
  async function save(input: UserFormValues) {
    const current = editor;
    if (!current) return;
    await run(async () => {
      if (current.mode === 'create') setSecret(await createUser(input));
      else {
        await updateUser(current.user.id, {
          name: input.name,
          role: input.role,
          active: Boolean(current.user.active)
        });
        toast.success(t('users.saved'));
      }
      setEditor(null);
    });
  }
  async function confirmAction() {
    const current = confirm;
    if (!current) return;
    await run(async () => {
      const { user } = current;
      if (current.kind === 'reset') setSecret(await resetUserPassword(user.id));
      else if (current.kind === 'revoke') {
        await revokeUserSessions(user.id);
        toast.success(t('users.done'));
      } else {
        await updateUser(user.id, { name: user.name, role: user.role, active: current.kind === 'activate' });
        toast.success(t('users.done'));
      }
      setConfirm(null);
    });
  }
  const rows = (users.data ?? []).filter((user) => matchesSearch(`${user.name} ${user.email}`, search));
  const columns: TableColumn<User>[] = [
    {
      key: 'name',
      header: t('users.name'),
      render: (user) => (
        <div className="table-identity">
          <span className="table-icon">
            <ShieldCheck size={17} />
          </span>
          <div>
            <strong>{user.name}</strong>
            {user.id === currentUserId && (
              <>
                {' '}
                <Badge variant="outline" className="status-badge status-info">
                  {t('users.you')}
                </Badge>
              </>
            )}
            <div className="table-secondary">{user.email}</div>
          </div>
        </div>
      )
    },
    { key: 'role', header: t('users.role'), render: (user) => t(user.role === 'super_admin' ? 'ui.superAdmin' : 'ui.branchManager') },
    {
      key: 'lastLogin',
      header: t('users.lastLogin'),
      render: (user) => (
        <span className="table-secondary">
          {user.last_login_at
            ? format.dateTime(new Date(user.last_login_at * 1000), { dateStyle: 'medium', timeStyle: 'short' })
            : t('users.never')}
        </span>
      )
    },
    {
      key: 'status',
      header: t('fields.status'),
      render: (user) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className={user.active ? 'status-badge status-success' : 'status-badge status-neutral'}>
            <span className="badge-dot" />
            {t(user.active ? 'common.active' : 'common.inactive')}
          </Badge>
          {user.must_change_password ? (
            <Badge variant="outline" className="status-badge status-warning">
              {t('users.mustChange')}
            </Badge>
          ) : null}
        </div>
      )
    },
    {
      key: 'actions',
      header: t('users.actions'),
      render: (user) =>
        user.id === currentUserId ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`${t('users.actions')}: ${user.name}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  setError(null);
                  setEditor({ mode: 'edit', user });
                }}
              >
                <Pencil />
                {t('users.edit')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setConfirm({ kind: 'reset', user })}>
                <KeyRound />
                {t('users.resetPassword')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setConfirm({ kind: 'revoke', user })}>
                <LogOut />
                {t('users.revokeSessions')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {user.active ? (
                <DropdownMenuItem variant="destructive" onSelect={() => setConfirm({ kind: 'deactivate', user })}>
                  <Ban />
                  {t('users.deactivate')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => setConfirm({ kind: 'activate', user })}>
                  <UserCheck />
                  {t('users.activate')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
    }
  ];
  const confirmCopy = confirm && {
    title: t(
      `users.${confirm.kind === 'reset' ? 'resetTitle' : confirm.kind === 'revoke' ? 'revokeTitle' : confirm.kind === 'deactivate' ? 'deactivateTitle' : 'activateTitle'}`
    ),
    text: t(
      `users.${confirm.kind === 'reset' ? 'resetConfirm' : confirm.kind === 'revoke' ? 'revokeConfirm' : confirm.kind === 'deactivate' ? 'deactivateConfirm' : 'activateConfirm'}`,
      { name: confirm.user.name }
    )
  };

  return (
    <>
      <PageHeading
        eyebrow={t('ui.administration')}
        title={t('nav.users')}
        description={t('modules.users')}
        action={
          <Button
            onClick={() => {
              setError(null);
              setEditor({ mode: 'create' });
            }}
          >
            <Plus />
            {t('users.create')}
          </Button>
        }
      />
      <ErrorNotice onRetry={users.reload}>{users.error && t(users.error)}</ErrorNotice>
      {users.pending ? (
        <LoadingState>{t('common.loading')}</LoadingState>
      ) : (
        !users.error && (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(user) => user.id}
            emptyLabel={t('common.empty')}
            filtered={Boolean(search.trim())}
            toolbar={
              <ListToolbar
                title={t('users.list')}
                count={rows.length}
                search={search}
                onSearch={setSearch}
                searchLabel={t('users.search')}
                onRefresh={users.reload}
              />
            }
          />
        )
      )}

      <FormDialog
        open={Boolean(editor)}
        onOpenChange={(open) => {
          if (!open) {
            setEditor(null);
            setError(null);
          }
        }}
        saving={saving}
        title={t(editor?.mode === 'edit' ? 'users.edit' : 'users.create')}
        description={t(editor?.mode === 'edit' ? 'users.editDesc' : 'users.createDesc')}
      >
        <ErrorNotice>{error && t(error)}</ErrorNotice>
        {editor && (
          <UserForm
            key={editor.mode === 'edit' ? editor.user.id : 'new'}
            user={editor.mode === 'edit' ? editor.user : undefined}
            saving={saving}
            onSubmit={save}
            onCancel={() => setEditor(null)}
          />
        )}
      </FormDialog>

      <FormDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            setError(null);
          }
        }}
        saving={saving}
        title={confirmCopy?.title ?? ''}
        description={confirmCopy?.text ?? ''}
      >
        <ErrorNotice>{error && t(error)}</ErrorNotice>
        <div className="form-actions">
          <Button variant="outline" disabled={saving} onClick={() => setConfirm(null)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant={confirm?.kind === 'deactivate' || confirm?.kind === 'reset' ? 'destructive' : 'default'}
            disabled={saving}
            onClick={() => {
              void confirmAction();
            }}
          >
            {t('users.confirm')}
          </Button>
        </div>
      </FormDialog>
      <TempPasswordDialog result={secret} onClose={() => setSecret(null)} />
    </>
  );
}
