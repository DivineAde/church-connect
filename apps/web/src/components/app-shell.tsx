'use client';

import { Button, cn, controlClass, Skeleton } from '@churchconnect/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Globe,
  HandHeart,
  HeartHandshake,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Mail,
  Megaphone,
  MessagesSquare,
  PanelLeft,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { Avatar, useGet } from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { api, resetCsrf } from '@/lib/api';
import { Logo, Mark } from './logo';
import { ScrollFx } from './scroll-fx';

type Item = [href: string, label: string, icon: typeof Users, show: boolean];

// Only how the sidebar looks is remembered here. Nothing about the account.
const SIDEBAR = 'sidebar';
const listeners = new Set<() => void>();
const readCollapsed = () => {
  try {
    return localStorage.getItem(SIDEBAR) === 'collapsed';
  } catch {
    return false;
  }
};
function useCollapsed() {
  const collapsed = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    readCollapsed,
    () => false,
  );
  const toggle = () => {
    try {
      localStorage.setItem(SIDEBAR, collapsed ? 'open' : 'collapsed');
    } catch {
      /* Private windows may refuse; the sidebar then stays open. */
    }
    listeners.forEach((notify) => notify());
  };
  return [collapsed, toggle] as const;
}

/** Jumps to any screen the signed-in person may open. */
function PageSearch({ pages }: { pages: Item[] }) {
  const [term, setTerm] = useState('');
  const router = useRouter();
  const found = term.trim()
    ? pages.filter(([, label]) => label.toLowerCase().includes(term.trim().toLowerCase()))
    : [];
  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 sm:max-w-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!found[0]) return;
        setTerm('');
        router.push(found[0][0]);
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <input
        type="search"
        aria-label="Search pages"
        placeholder="Search pages"
        className={cn(controlClass(), 'pl-9')}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setTerm('')}
      />
      {term.trim() && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-auto border border-line bg-bg shadow-lift rounded-control">
          {found.length === 0 && <li className="p-3 text-sm text-muted">No page matches.</li>}
          {found.map(([href, label, Icon]) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setTerm('')}
                className="flex min-h-11 items-center gap-3 px-3 hover:bg-surface"
              >
                <Icon className="size-4 text-muted" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

/** Client-side gate for convenience. The API enforces access on every request. */
export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const client = useQueryClient();
  const signedOut = me.data === null;
  const [collapsed, toggle] = useCollapsed();
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!signedOut) return;
    if (window.location.pathname === '/check-in') {
      sessionStorage.setItem('next', `/check-in${window.location.hash}`);
    }
    router.replace('/login');
  }, [signedOut, router]);

  useEffect(() => {
    drawer.current?.close();
  }, [path]);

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
  const church = useGet<{ name: string }>('/visitors/church', Boolean(me.data));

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
  const groups: [string, Item[]][] = (
    [
      [
        'General',
        [
          ['/dashboard', 'Overview', LayoutGrid, true],
          ['/dashboard/notifications', 'Notifications', Bell, true],
          ['/dashboard/reports', 'Reports', BarChart3, has('reports.read')],
        ],
      ],
      [
        'People',
        [
          ['/dashboard/members', 'Members', Users, has('members.read')],
          [
            '/dashboard/visitors',
            'Visitors',
            UserPlus,
            has('visitors.create', 'visitors.follow_up'),
          ],
          ['/dashboard/departments', 'Departments', Building2, true],
          [
            '/dashboard/attendance',
            'Attendance',
            ClipboardCheck,
            has('attendance.read', 'attendance.create', 'departments.lead'),
          ],
        ],
      ],
      [
        'Church life',
        [
          ['/dashboard/events', 'Events', CalendarDays, true],
          ['/dashboard/announcements', 'Announcements', Megaphone, true],
          ['/dashboard/volunteer', 'Volunteering', HeartHandshake, true],
        ],
      ],
      [
        'Care',
        [
          ['/dashboard/prayer', 'Prayer', HandHeart, true],
          ['/dashboard/counselling', 'Counselling', MessagesSquare, true],
          ['/dashboard/welfare', 'Welfare', LifeBuoy, true],
        ],
      ],
      [
        'Administration',
        [
          ['/dashboard/users', 'Users', ShieldCheck, has('users.manage')],
          ['/dashboard/settings', 'Church settings', Settings, has('settings.manage')],
          ['/dashboard/audit', 'Audit log', ScrollText, has('settings.manage')],
          ['/dashboard/email', 'Email delivery', Mail, has('settings.manage')],
        ],
      ],
    ] as [string, Item[]][]
  )
    .map(([name, items]): [string, Item[]] => [name, items.filter((i) => i[3])])
    .filter(([, items]) => items.length > 0);
  const pages: Item[] = [
    ...groups.flatMap(([, items]) => items),
    ['/account', 'Account', Users, true],
  ];
  const name = me.data?.name ?? '';

  const sidebar = (mini: boolean) => (
    <>
      <div className="flex min-h-16 items-center gap-3 border-b border-line px-4">
        <Mark size={30} className="shrink-0" />
        <p className={cn('min-w-0 leading-tight', mini && 'sr-only')}>
          <span className="block font-bold">ChurchConnect</span>
          <span className="block truncate text-xs text-muted">
            {church.data?.data.name ?? 'Your parish'}
          </span>
        </p>
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto p-2">
        {groups.map(([group, items]) => (
          <div key={group} className="mb-1">
            <p className={cn('px-3 py-1 text-xs text-muted', mini && 'sr-only')}>{group}</p>
            <ul>
              {items.map(([href, label, Icon]) => (
                <li key={href}>
                  <Link
                    href={href}
                    title={mini ? label : undefined}
                    aria-current={active(href) ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center gap-3 px-3 text-sm font-medium lg:min-h-9 rounded-btn',
                      mini && 'justify-center',
                      active(href) ? 'btn-ink' : 'hover:bg-bg',
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className={cn('min-w-0 flex-1 truncate', mini && 'sr-only')}>
                      {label}
                    </span>
                    {href === '/dashboard/notifications' && unread > 0 && !mini && (
                      <span className="bg-brand px-1.5 text-xs text-white rounded-full">
                        {unread}
                        <span className="sr-only"> unread</span>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="grid gap-1 border-t border-line p-2">
        <Link
          href="/church"
          className={cn(
            'flex min-h-11 items-center gap-3 px-3 text-sm font-medium hover:bg-bg rounded-btn',
            mini && 'justify-center',
          )}
        >
          <Globe className="size-4 shrink-0" aria-hidden />
          <span className={cn(mini && 'sr-only')}>Parish website</span>
        </Link>
        <Link
          href="/account"
          aria-current={active('/account') ? 'page' : undefined}
          className={cn(
            'flex min-h-14 items-center gap-3 px-2 hover:bg-bg rounded-control aria-[current=page]:bg-bg aria-[current=page]:shadow-soft',
            mini && 'justify-center',
          )}
        >
          <Avatar name={name || 'Account'} className="size-9" />
          <span className={cn('min-w-0 leading-tight', mini && 'sr-only')}>
            <span className="block truncate text-sm font-bold">{name || 'Account'}</span>
            <span className="block truncate text-xs text-muted">{me.data?.email}</span>
          </span>
        </Link>
        <button
          type="button"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className={cn(
            'flex min-h-11 cursor-pointer items-center gap-3 px-3 text-sm font-medium hover:bg-bg rounded-btn',
            mini && 'justify-center',
          )}
        >
          <LogOut className="size-4 shrink-0" aria-hidden />
          <span className={cn(mini && 'sr-only')}>Sign out</span>
        </button>
      </div>
    </>
  );

  return (
    <div
      className={cn(
        'min-h-dvh bg-bg lg:grid [--btn-radius:var(--radius-tile)]',
        collapsed ? 'lg:grid-cols-[4.5rem_1fr]' : 'lg:grid-cols-[16rem_1fr]',
      )}
    >
      <ScrollFx />
      <aside className="sticky top-0 flex h-dvh flex-col border-r border-line bg-surface max-lg:hidden print:hidden">
        {sidebar(collapsed)}
      </aside>
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => e.target === e.currentTarget && drawer.current?.close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-surface text-ink backdrop:bg-[#07080b]/60"
      >
        <div className="flex h-full flex-col">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => drawer.current?.close()}
            className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center hover:bg-bg rounded-btn"
          >
            <X className="size-5" aria-hidden />
          </button>
          {sidebar(false)}
        </div>
      </dialog>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-2 border-b border-line bg-bg px-3 sm:px-6 print:hidden">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => drawer.current?.showModal()}
            className="grid size-11 shrink-0 cursor-pointer place-items-center border border-line lg:hidden rounded-btn"
          >
            <PanelLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Collapse sidebar"
            aria-pressed={collapsed}
            onClick={toggle}
            className="grid size-11 shrink-0 cursor-pointer place-items-center border border-line hover:bg-surface max-lg:hidden rounded-btn"
          >
            <PanelLeft className="size-4" aria-hidden />
          </button>
          <PageSearch pages={pages} />
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/dashboard/notifications"
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              className="relative grid size-11 shrink-0 place-items-center border border-line hover:bg-surface rounded-btn"
            >
              <Bell className="size-4" aria-hidden />
              {unread > 0 && (
                <span className="absolute top-2 right-2 size-2 bg-brand rounded-full" />
              )}
            </Link>
            <Link href="/account" aria-label="Your account" className="max-sm:hidden">
              <Avatar name={name || 'Account'} className="size-11" />
            </Link>
          </div>
        </header>
        <main id="main" className="w-full min-w-0 flex-1 p-4 sm:p-6 xl:p-8">
          <div className="mx-auto max-w-[80rem]">
            {me.data ? (
              children
            ) : (
              <div className="grid gap-4">
                <span className="sr-only" role="status">
                  Loading your account
                </span>
                <Logo />
                <Skeleton className="h-9 w-56" />
                <Skeleton className="h-40 w-full" />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
