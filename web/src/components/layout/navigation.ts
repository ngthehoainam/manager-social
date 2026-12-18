import { LayoutDashboard, Users, FileText, BookmarkCheck, ContactRound, Upload, Globe2, Plug, UserRound } from 'lucide-react';

export const navigationItems = [
  { key: 'dashboard', href: '/', adminOnly: false, icon: LayoutDashboard, group: null },
  { key: 'users', href: '/users', adminOnly: true, icon: Users, group: null },
  { key: 'posts', href: '/posts', adminOnly: true, icon: FileText, group: 'social' },
  { key: 'followed', href: '/followed', adminOnly: true, icon: BookmarkCheck, group: 'social' },
  { key: 'authors', href: '/authors', adminOnly: true, icon: ContactRound, group: 'social' },
  { key: 'imports', href: '/imports', adminOnly: true, icon: Upload, group: 'settings' },
  { key: 'platforms', href: '/settings/platforms', adminOnly: true, icon: Globe2, group: 'settings' },
  { key: 'connections', href: '/settings/connections', adminOnly: true, icon: Plug, group: 'settings' },
  { key: 'account', href: '/account', adminOnly: false, icon: UserRound, group: null }
] as const;
