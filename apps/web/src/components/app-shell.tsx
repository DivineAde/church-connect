'use client';

import { Button, cn, Skeleton } from '@churchconnect/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { toast } from 'sonner';
import { useGet } from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { api, resetCsrf } from '@/lib/api';
import { Logo } from './logo';

/** Client-side gate for convenience. The API enforces access on every request. */
export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const client = useQueryClient();
  const signedOut = me.data === null;

  useEffect(() => {
    if (!signedOut) return;
    if (window.location.pathname === '/check-in') {
      sessionStorage.setItem('next', `/check-in${window.location.hash}`);
    }
    router.replace('/login');
  }, [signedOut, router]);

  const ready = Boolean(me.data);
  useEffect(() => {
    document
      .querySelector('nav [aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [path, ready]);

  const logout = useMutation({
    mutationFn: () => api.request('/auth/logout', { method: 'POST', skipRefresh: true }),
    onSuccess: () => {
      resetCsrf();
      client.clear();
      router.replace('/login');
    },
    onError: () => toast.error('Could not sign out. Try again.', { id: 'logout' }),
  });

  const unreadQuery = useGet<{ count: number }>('/notifications/unread', Boolean(me.data));
  const unread = unreadQuery.data?.data.count ?? 0;

  if (me.isError) {
    return (
      <main id="main" className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
        <p>The server cannot be reached.</p>
        <Button onClick={() => void me.refetch()}>Try again</Button>
      </main>
    );
  }

  const has = (...list: string[]) => list.some((p) => me.data?.permissions.includes(p));
  const active = (href: string) =>
    path === href || (href !== '/dashboard' && path.startsWith(`${href}/`));
  const links = (
    [
      ['/dashboard', 'Overview', true],
      ['/dashboard/notifications', unread ? `Notifications (${unread})` : 'Notifications', true],
      ['/dashboard/reports', 'Reports', has('reports.read')],
      ['/dashboard/members', 'Members', has('members.read')],
      ['/dashboard/visitors', 'Visitors', has('visitors.create', 'visitors.follow_up')],
      ['/dashboard/departments', 'Departments', true],
      [
        '/dashboard/attendance',
        'Attendance',
        has('attendance.read', 'attendance.create', 'departments.lead'),
      ],
      ['/dashboard/events', 'Events', true],
      ['/dashboard/announcements', 'Announcements', true],
      ['/dashboard/prayer', 'Prayer', true],
      ['/dashboard/counselling', 'Counselling', true],
      ['/dashboard/welfare', 'Welfare', true],
      ['/dashboard/volunteer', 'Volunteering', true],
      ['/dashboard/users', 'Users', has('users.manage')],
      ['/dashboard/settings', 'Church settings', has('settings.manage')],
      ['/dashboard/audit', 'Audit log', has('settings.manage')],
      ['/dashboard/email', 'Email delivery', has('settings.manage')],
      ['/account', 'Account', true],
    ] as [string, string, boolean][]
  ).filter(([, , show]) => show);

  return (
    <div className="min-h-dvh bg-surface md:grid md:grid-cols-[15rem_1fr]">
      <header className="print:hidden flex flex-wrap items-center justify-between gap-3 border-line bg-bg p-4 max-md:border-b md:flex-col md:items-stretch md:justify-start md:gap-6 md:border-r">
        <Logo />
        <nav
          aria-label="Main"
          className="flex gap-1 max-md:order-last max-md:w-full max-md:overflow-x-auto max-md:p-1 md:flex-col"
        >
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? 'page' : undefined}
              className={cn(
                'flex min-h-11 shrink-0 items-center rounded-lg px-3 font-medium',
                active(href) ? 'bg-brand text-white' : 'hover:bg-surface',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Button
          variant="secondary"
          className="md:mt-auto"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          Sign out
        </Button>
      </header>
      <main id="main" className="w-full max-w-5xl min-w-0 p-5 md:p-10">
        {me.data ? (
          children
        ) : (
          <div className="grid gap-4">
            <span className="sr-only" role="status">
              Loading your account
            </span>
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}
      </main>
    </div>
  );
}
