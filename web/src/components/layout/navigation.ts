import { LayoutDashboard, Users } from 'lucide-react';

export const navigationItems = [
  { key: 'dashboard', href: '/', adminOnly: false, icon: LayoutDashboard },
  { key: 'users', href: '/users', adminOnly: true, icon: Users }
] as const;
