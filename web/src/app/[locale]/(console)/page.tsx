import { getTranslations } from 'next-intl/server';
import { ArrowRight, BookmarkCheck, FileText, Upload, UserRound } from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { requireUser } from '@/lib/server/session';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser(locale);
  const t = await getTranslations();
  const shortcuts =
    user.role === 'super_admin'
      ? [
          { href: '/posts', title: t('nav.posts'), description: t('dashboard.posts'), icon: FileText },
          { href: '/followed', title: t('nav.followed'), description: t('dashboard.followed'), icon: BookmarkCheck },
          { href: '/imports', title: t('nav.imports'), description: t('dashboard.imports'), icon: Upload }
        ]
      : [{ href: '/account', title: t('account.title'), description: t('account.description'), icon: UserRound }];

  return (
    <div className="grid gap-6">
      <section className="flex items-center justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs sm:p-8">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('nav.dashboard')}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground wrap-anywhere">{t('dashboard.greeting', { name: user.name })}</p>
        </div>
        <BrandLogo variant="badge" />
      </section>
      <section aria-labelledby="dashboard-shortcuts" className="grid gap-3">
        <h2 id="dashboard-shortcuts" className="text-base font-semibold">
          {t('dashboard.shortcuts')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Card className="h-full gap-3 transition-colors group-hover:border-primary/40 group-hover:bg-accent/40">
                <CardHeader className="gap-3">
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-accent p-2.5 text-primary">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <ArrowRight size={18} className="text-primary" aria-hidden="true" />
                  </div>
                  <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
