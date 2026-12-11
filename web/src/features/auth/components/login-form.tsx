'use client';
import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { loginSchema } from '@manager-social/shared';
import { login } from '../auth.api';
import { loginErrorKey } from '@/lib/client/errors';
import type { UiErrorKey } from '@/lib/client/errors';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField, Input } from '@/components/ui/form-field';
import { ErrorNotice } from '@/components/ui/feedback';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { BrandLogo } from '@/components/ui/brand-logo';

export function LoginForm() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<UiErrorKey | null>(null);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    const form = new FormData(event.currentTarget);
    const input = loginSchema.safeParse({ email: form.get('email'), password: form.get('password') });
    if (!input.success) {
      setError('errors.credentials');
      return;
    }
    setPending(true);
    try {
      await login(input.data);
      router.replace('/');
      router.refresh();
    } catch (cause) {
      setError(loginErrorKey(cause));
    } finally {
      setPending(false);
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
            <p className="eyebrow">{t('ui.loginEyebrow')}</p>
            <h2>{t('ui.loginBrandTitle')}</h2>
            <p>{t('ui.loginBrandText')}</p>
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
          <Card className="login-card border-0 shadow-none">
            <div className="login-mobile-brand">
              <BrandLogo variant="badge" />
            </div>
            <div>
              <p className="eyebrow">{t('ui.loginEyebrow')}</p>
              <h1>{t('login.title')}</h1>
              <p className="muted">{t('login.subtitle')}</p>
            </div>
            <form onSubmit={submit} aria-busy={pending}>
              <FormField label={t('login.email')}>
                <Input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                  placeholder="name@example.com"
                  disabled={pending}
                />
              </FormField>
              <div className="password-group">
                <FormField label={t('login.password')}>
                  <Input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    maxLength={128}
                    disabled={pending}
                    className="pr-12"
                  />
                </FormField>
                <Button
                  className="password-toggle"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t(showPassword ? 'ui.hidePassword' : 'ui.showPassword')}
                  aria-pressed={showPassword}
                  aria-controls="login-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>
              <ErrorNotice>{error && t(error)}</ErrorNotice>
              <Button type="submit" size="lg" disabled={pending} className="w-full">
                {pending ? <LoaderCircle className="animate-spin" /> : null}
                {t(pending ? 'common.loading' : 'login.submit')}
                {!pending && <ArrowRight />}
              </Button>
            </form>
            <p className="login-security">
              <ShieldCheck size={16} aria-hidden="true" />
              {t('ui.secureLogin')}
            </p>
          </Card>
          <p className="login-footer">{t('login.footer')}</p>
        </div>
      </div>
    </main>
  );
}
