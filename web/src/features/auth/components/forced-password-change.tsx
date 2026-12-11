'use client';
import { useState } from 'react';
import { KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useRouter } from '@/i18n/navigation';
import { logout } from '../auth.api';
import { ChangePasswordForm } from './change-password-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BrandLogo } from '@/components/ui/brand-logo';
import { LanguageSwitcher } from '@/components/ui/language-switcher';

// First sign-in with a temporary password. Shown outside the console shell: until the password is changed the
// API refuses every other request. Same frame as the login page, so it reads as the last step of signing in.
export function ForcedPasswordChange({ email }: { email: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  async function signOut() {
    setLeaving(true);
    try {
      await logout();
      router.replace('/login');
      router.refresh();
    } catch {
      toast.error(t('errors.unavailable'));
      setLeaving(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-layout">
        <section className="login-brand-panel" aria-label={t('common.club')}>
          <div className="login-brand-heading">
            <BrandLogo variant="badge" />
            <span>
              Tâm Việt<small>TAEKWONDO CLUB</small>
            </span>
          </div>
          <div className="login-brand-copy">
            <p className="eyebrow">{t('account.forcedBrandEyebrow')}</p>
            <h2>{t('account.forcedBrandTitle')}</h2>
            <p>{t('account.forcedBrandText')}</p>
          </div>
          <div className="login-brand-footer">
            <span className="brand-rule" />
            {t('common.club')}
          </div>
        </section>
        <div className="login-form-column">
          <div className="login-languages">
            <LanguageSwitcher />
          </div>
          <Card className="login-card forced-card border-0 shadow-none">
            <div className="login-mobile-brand">
              <BrandLogo variant="badge" />
            </div>
            <div className="forced-heading">
              <span className="forced-icon" aria-hidden="true">
                <KeyRound size={20} />
              </span>
              <div>
                <h1>{t('account.forcedTitle')}</h1>
                <p className="muted">{t('account.forcedText')}</p>
              </div>
            </div>
            <div className="forced-account">
              <UserRound size={16} aria-hidden="true" />
              <span>
                {t('account.signedInAs')} <strong>{email}</strong>
              </span>
            </div>
            <ChangePasswordForm
              mode="forced"
              onDone={() => {
                toast.success(t('account.changed'));
                router.replace('/');
                router.refresh();
              }}
            />
            <p className="forced-signout">
              {t('account.notYou')}
              <Button variant="link" size="sm" disabled={leaving} onClick={() => void signOut()}>
                {t('common.logout')}
              </Button>
            </p>
            <p className="login-security">
              <ShieldCheck size={16} aria-hidden="true" />
              {t('ui.secureLogin')}
            </p>
          </Card>
        </div>
      </div>
    </main>
  );
}
