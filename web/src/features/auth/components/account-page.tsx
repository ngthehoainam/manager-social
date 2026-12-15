'use client';
import { useState } from 'react';
import type { CurrentUser } from '@manager-social/shared';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ChangePasswordForm } from './change-password-form';
import { Card } from '@/components/ui/card';
import { PageHeading } from '@/components/ui/page-heading';

export function AccountPage({ user }: { user: CurrentUser }) {
  const t = useTranslations();
  const [formKey, setFormKey] = useState(0);
  return (
    <>
      <PageHeading eyebrow={t('common.management')} title={t('account.title')} description={t('account.description')} />
      <div className="account-grid">
        <Card className="account-card">
          <h2>{t('account.profile')}</h2>
          <dl className="account-details">
            <div>
              <dt>{t('users.name')}</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>{t('login.email')}</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>{t('account.role')}</dt>
              <dd>{t(user.role === 'super_admin' ? 'ui.superAdmin' : 'ui.branchManager')}</dd>
            </div>
          </dl>
        </Card>
        <Card className="account-card">
          <h2>{t('account.passwordTitle')}</h2>
          <ChangePasswordForm
            key={formKey}
            onDone={() => {
              toast.success(t('account.changed'));
              setFormKey(formKey + 1);
            }}
          />
        </Card>
      </div>
    </>
  );
}
