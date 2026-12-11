'use client';
import type { Role } from '@manager-social/shared';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { navigationItems } from './navigation';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Separator } from '@/components/ui/separator';

export function SidebarContent({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const t = useTranslations();
  const path = usePathname();
  return (
    <div className="sidebar-content">
      <Link href="/" className="brand" onClick={onNavigate}>
        <BrandLogo />
        <span>
          Tâm Việt<small>TAEKWONDO</small>
        </span>
      </Link>
      <nav aria-label={t('ui.navigation')} className="sidebar-nav">
        {navigationItems
          .filter((item) => !item.adminOnly || role === 'super_admin')
          .map(({ key, href, icon: Icon, group }, index, items) => {
            const active = path === href;
            return (
              <div key={key}>
                {group && (index === 0 || items[index - 1]?.group !== group) && <div className="nav-group-title">{t(`nav.${group}Group`)}</div>}
                <Link
                  href={href}
                  onClick={onNavigate}
                  className={`${active ? 'nav-link active' : 'nav-link'}${group ? ' nav-child' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{t('nav.' + key)}</span>
                </Link>
              </div>
            );
          })}
      </nav>
      <div className="sidebar-footer">
        <Separator />
        <div>
          <span className="status-dot" />
          {t('common.club')}
        </div>
      </div>
    </div>
  );
}
export function Sidebar({ role }: { role: Role }) {
  return (
    <aside className="sidebar">
      <SidebarContent role={role} />
    </aside>
  );
}
