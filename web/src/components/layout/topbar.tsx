'use client';
import { useState } from 'react';
import type { CurrentUser } from '@manager-social/shared';
import { ChevronDown, LoaderCircle, LogOut, Menu, Moon, ShieldCheck, Sun, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { logout } from '@/features/auth/auth.api';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { SidebarContent } from './sidebar';
import { navigationItems } from './navigation';

export function Topbar({ user }: { user: CurrentUser }) {
  const t = useTranslations();
  const router = useRouter();
  const path = usePathname();
  const [pending, setPending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(false);
  function toggleTheme() {
    const nextDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', nextDark);
    document.cookie = `ms_theme=${nextDark ? 'dark' : 'light'}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setDark(nextDark);
  }
  const current = navigationItems.find((item) => item.href === path || (item.href !== '/' && path.startsWith(`${item.href}/`)));
  const title = path === '/account' ? t('account.menu') : t(`nav.${current?.key ?? 'dashboard'}`);
  const roleLabel = t(user.role === 'super_admin' ? 'ui.superAdmin' : 'ui.branchManager');
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  async function signOut() {
    setPending(true);
    try {
      await logout();
      router.replace('/login');
      router.refresh();
    } catch {
      toast.error(t('errors.unavailable'));
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <a href="#main-content" className="skip-link">
        {t('ui.skipContent')}
      </a>
      <header className="topbar">
        <div className="topbar-context">
          <div className="mobile-menu-trigger">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label={t('ui.menu')}>
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="mobile-menu w-80 max-w-[85vw] gap-0 bg-card p-0" closeLabel={t('ui.close')}>
                <SheetTitle className="sr-only">{t('ui.navigation')}</SheetTitle>
                <SheetDescription className="sr-only">{t('common.management')}</SheetDescription>
                <SidebarContent role={user.role} onNavigate={() => setMenuOpen(false)} />
              </SheetContent>
            </Sheet>
          </div>
          <div className="topbar-heading">
            <span>{t('common.management')}</span>
            <p>{title}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <Button variant="outline" size="icon" onClick={toggleTheme} aria-label={dark ? 'Dùng giao diện sáng' : 'Dùng giao diện tối'}>
            {dark ? <Sun /> : <Moon />}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="account-trigger" disabled={pending} aria-label={`${t('ui.account')}: ${user.name}`}>
                <span className="user-avatar" aria-hidden="true">
                  {pending ? <LoaderCircle className="animate-spin" /> : initials}
                </span>
                <span className="account-name">
                  {user.name}
                  <small>{roleLabel}</small>
                </span>
                <ChevronDown className="account-chevron" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel>
                <span className="account-menu-name">{user.name}</span>
                <span className="account-menu-email">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="account-menu-role">
                <ShieldCheck size={14} />
                {roleLabel}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/account">
                  <UserRound />
                  {t('account.menu')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => {
                  void signOut();
                }}
                disabled={pending}
              >
                <LogOut />
                {t('common.logout')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    </>
  );
}
