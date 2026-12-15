import type { CurrentUser } from '@manager-social/shared';
import type { ReactNode } from 'react';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return (
    <div className="app-shell">
      <Sidebar role={user.role} />
      <div className="main-column">
        <Topbar user={user} />
        <main className="content" id="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
