'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, buttonClass, cn } from '@churchconnect/ui';
import {
  BarChart3,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Megaphone,
  UserPlus,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import {
  day,
  Loaded,
  Page,
  Panel,
  Stat,
  Stats,
  Table,
  useAction,
  useGet,
  words,
} from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { Bars, type Point } from '@/features/reports/charts';
import { roleName } from '@/features/users/role-name';

interface Announcement {
  id: string;
  title: string;
  body: string;
  department: string | null;
  publishAt: string | null;
  read: boolean;
}
interface Event {
  id: string;
  title: string;
  startsAt: string;
  location: string;
  registered: boolean;
  status: string;
}
interface Overview {
  totals: { members: number; activeMembers: number; upcomingEvents: number };
  newMembers: { value: number; previous: number };
  visitors: { value: number; previous: number };
  attendance: { value: number; previous: number };
  trend: Point[];
  followUp: Point[];
}

const change = ({ value, previous }: { value: number; previous: number }) =>
  value === previous
    ? 'Same as the 90 days before'
    : `${value > previous ? 'Up' : 'Down'} ${Math.abs(value - previous)} on the 90 days before`;

export default function DashboardPage() {
  const { data: me } = useMe();
  const reports = Boolean(me?.permissions.includes('reports.read'));
  const announcements = useGet<Announcement[]>('/announcements');
  const events = useGet<Event[]>('/events');
  const attendance = useGet<{ id: string; title: string; startsAt: string }[]>('/attendance/mine');
  const overview = useGet<Overview>('/reports/overview', reports);
  const action = useAction();
  if (!me) return null;
  const now = new Date().toISOString();
  const published = announcements.data?.data.filter((a) => a.publishAt && a.publishAt <= now);
  const coming = events.data?.data.filter((e) => e.status === 'PUBLISHED');
  const o = overview.data?.data;
  const stages = o?.followUp ?? [];
  const most = Math.max(1, ...stages.map((s) => s.value));

  return (
    <Page
      title={`Welcome, ${me.name}`}
      description={
        <span className="flex flex-wrap items-center gap-2">
          {me.roles.map((r) => (
            <Badge key={r}>{roleName(r)}</Badge>
          ))}
        </span>
      }
      actions={
        reports && (
          <Link href="/dashboard/reports" className={buttonClass()}>
            <BarChart3 className="size-4" aria-hidden />
            Full reports
          </Link>
        )
      }
    >
      {o ? (
        <Stats>
          <Stat
            label="Members"
            value={o.totals.members}
            hint={`${o.totals.activeMembers} active`}
            icon={Users}
          />
          <Stat
            label="New members"
            value={o.newMembers.value}
            hint={change(o.newMembers)}
            icon={UserPlus}
          />
          <Stat label="Visitors" value={o.visitors.value} hint={change(o.visitors)} icon={Users} />
          <Stat
            label="Attendance"
            value={o.attendance.value}
            hint={change(o.attendance)}
            icon={ClipboardCheck}
          />
        </Stats>
      ) : (
        <Stats>
          <Stat
            label="Unread notices"
            value={published?.filter((a) => !a.read).length ?? 0}
            icon={Megaphone}
          />
          <Stat label="Upcoming events" value={coming?.length ?? 0} icon={CalendarDays} />
          <Stat
            label="Events you joined"
            value={coming?.filter((e) => e.registered).length ?? 0}
            icon={CalendarCheck}
          />
          <Stat
            label="Your check-ins"
            value={attendance.data?.data.length ?? 0}
            hint="Most recent ones"
            icon={ClipboardCheck}
          />
        </Stats>
      )}

      {o && (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Bars
            title="Attendance by session"
            data={o.trend.map((p) => ({ ...p, label: day(p.label) }))}
          />
          <Panel
            title="Visitor follow-up"
            description="Where recent guests stand"
            action={
              <Link href="/dashboard/reports" className={buttonClass('secondary')}>
                View all
              </Link>
            }
          >
            {stages.length === 0 ? (
              <p className="text-muted">No visitors in this period.</p>
            ) : (
              <ul className="grid gap-4">
                {stages.map((s) => (
                  <li key={s.label} className="grid gap-1.5">
                    <p className="flex justify-between gap-3 text-sm font-medium">
                      {words(s.label)}
                      <span className="tabular-nums">{s.value}</span>
                    </p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                      <div
                        className="h-full rounded-full bg-chart"
                        style={{ width: `${(s.value / most) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title="Announcements" flush>
          <div className="[&>div]:border-0">
            <Loaded query={announcements} empty="Nothing has been announced yet.">
              {() => (
                <ul className="divide-y divide-line">
                  {published?.slice(0, 5).map((a) => (
                    <li key={a.id} className="flex flex-wrap items-start gap-3 p-5">
                      <span
                        className={cn(
                          'mt-2 size-2 shrink-0 rounded-full',
                          a.read ? 'bg-line' : 'bg-brand',
                        )}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">
                          {a.title} {!a.read && <Badge tone="ok">New</Badge>}
                        </p>
                        <p className="text-sm text-muted">
                          {a.department ?? 'Whole church'}, {day(a.publishAt!)}
                        </p>
                        <p className="mt-1 text-sm whitespace-pre-line">{a.body}</p>
                      </div>
                      {!a.read && (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            action.mutate({ method: 'POST', path: `/announcements/${a.id}/read` })
                          }
                        >
                          Mark as read
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Loaded>
          </div>
        </Panel>
        <Panel title="Your attendance">
          <Loaded query={attendance} empty="Your check-ins will appear here.">
            {(list) => (
              <ul className="divide-y divide-line">
                {list.slice(0, 6).map((a) => (
                  <li key={a.id} className="flex justify-between gap-3 py-3 text-sm">
                    <span className="min-w-0 font-medium break-words">{a.title}</span>
                    <span className="shrink-0 text-muted">{day(a.startsAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Loaded>
        </Panel>
      </div>

      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Coming up</h2>
        <Loaded query={events} empty="No events are scheduled.">
          {() =>
            coming?.length ? (
              <Table
                caption="Coming up"
                columns={['Event', 'When', 'Where', 'Your place']}
                rows={coming.slice(0, 5).map((e) => ({
                  key: e.id,
                  cells: [
                    <span key="t" className="font-bold">
                      {e.title}
                    </span>,
                    formatDateTime(e.startsAt),
                    e.location,
                    <Link
                      key="l"
                      href="/dashboard/events"
                      className="inline-flex min-h-11 items-center font-medium text-brand hover:underline"
                    >
                      {e.registered ? 'You are registered' : 'See events'}
                    </Link>,
                  ],
                }))}
              />
            ) : (
              <p className="text-muted">No events are scheduled.</p>
            )
          }
        </Loaded>
      </section>
    </Page>
  );
}
