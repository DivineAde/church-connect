'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button } from '@churchconnect/ui';
import Link from 'next/link';
import { day, Loaded, Page, Row, Rows, useAction, useGet } from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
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

export default function DashboardPage() {
  const { data: me } = useMe();
  const announcements = useGet<Announcement[]>('/announcements');
  const events = useGet<Event[]>('/events');
  const attendance = useGet<{ id: string; title: string; startsAt: string }[]>('/attendance/mine');
  const action = useAction();
  if (!me) return null;
  const now = new Date().toISOString();

  return (
    <Page title={`Welcome, ${me.name}`}>
      <p className="flex flex-wrap gap-2">
        {me.roles.map((r) => (
          <Badge key={r} tone="ok">
            {roleName(r)}
          </Badge>
        ))}
      </p>
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">Announcements</h2>
        <Loaded query={announcements} empty="Nothing has been announced yet.">
          {(list) => (
            <Rows>
              {list
                .filter((a) => a.publishAt && a.publishAt <= now)
                .slice(0, 5)
                .map((a) => (
                  <Row key={a.id}>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {a.title} {!a.read && <Badge tone="ok">New</Badge>}
                      </p>
                      <p className="text-sm text-muted">
                        {a.department ?? 'Whole church'}, {day(a.publishAt!)}
                      </p>
                      <p className="mt-1 whitespace-pre-line">{a.body}</p>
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
                  </Row>
                ))}
            </Rows>
          )}
        </Loaded>
      </section>
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">Coming up</h2>
        <Loaded query={events} empty="No events are scheduled.">
          {(list) => (
            <Rows>
              {list
                .filter((e) => e.status === 'PUBLISHED')
                .slice(0, 3)
                .map((e) => (
                  <Row key={e.id}>
                    <div>
                      <p className="font-semibold">{e.title}</p>
                      <p className="text-sm text-muted">
                        {formatDateTime(e.startsAt)}, {e.location}
                      </p>
                    </div>
                    <Link
                      href="/dashboard/events"
                      className="inline-flex min-h-11 items-center text-brand underline"
                    >
                      {e.registered ? 'You are registered' : 'See events'}
                    </Link>
                  </Row>
                ))}
            </Rows>
          )}
        </Loaded>
      </section>
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">Your attendance</h2>
        <Loaded query={attendance} empty="Your check-ins will appear here.">
          {(list) => (
            <Rows>
              {list.map((a) => (
                <Row key={a.id}>
                  <span>{a.title}</span>
                  <span className="text-muted">{day(a.startsAt)}</span>
                </Row>
              ))}
            </Rows>
          )}
        </Loaded>
      </section>
    </Page>
  );
}
