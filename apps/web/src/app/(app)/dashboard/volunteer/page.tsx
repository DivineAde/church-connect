'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, buttonClass } from '@churchconnect/ui';
import Link from 'next/link';
import { useState } from 'react';
import {
  Avatar,
  Confirm,
  FormButton,
  Loaded,
  Page,
  type Spec,
  Status,
  Table,
  Tabs,
  useAction,
  useGet,
  words,
} from '@/features/admin/kit';
import { toCsvFile } from '@/features/admin/download';
import { useMe } from '@/features/auth/use-me';
import { profileSpecs } from '@/features/community/specs';

interface Profile {
  phone: string;
  skills: string;
  interests: string | null;
  availability: string;
  status: string;
}
interface Mine {
  profile: Profile | null;
  hours: number;
  shifts: {
    id: string;
    title: string;
    startsAt: string;
    status: string;
    hours: number;
    cancelled: boolean;
  }[];
}
interface Opportunity {
  id: string;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  places: number | null;
  departmentId: string | null;
  cancelledAt: string | null;
  filled: number;
  joined: boolean;
  canManage: boolean;
}

function Volunteers() {
  const list = useGet<(Profile & { userId: string; name: string })[]>('/volunteers');
  const report =
    useGet<{ userId: string; name: string; shifts: number; hours: number }[]>('/volunteers/report');
  const action = useAction();
  const set = (userId: string, status: string) =>
    action.mutate({ method: 'POST', path: `/volunteers/${userId}/status`, body: { status } });
  return (
    <>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Volunteers</h2>
        <Loaded query={list} empty="Nobody has registered yet.">
          {(rows) => (
            <Table
              caption="Volunteers"
              columns={['Name', 'Skills and interests', 'Free', 'Status', 'Actions']}
              rows={rows.map((v) => ({
                key: v.userId,
                cells: [
                  <span key="n" className="flex items-center gap-3">
                    <Avatar name={v.name} className="size-9" />
                    <span>
                      <span className="block font-bold">{v.name}</span>
                      <span className="text-muted">{v.phone}</span>
                    </span>
                  </span>,
                  `${v.skills}${v.interests ? `. Interested in: ${v.interests}` : ''}`,
                  v.availability,
                  <Status key="s" value={v.status} />,
                  <div key="a" className="flex flex-wrap gap-2">
                    {v.status !== 'APPROVED' && (
                      <Button disabled={action.isPending} onClick={() => set(v.userId, 'APPROVED')}>
                        Approve
                      </Button>
                    )}
                    {v.status === 'PENDING' && (
                      <Confirm
                        label="Decline"
                        question={`Decline ${v.name}'s registration?`}
                        onConfirm={() => set(v.userId, 'DECLINED')}
                      />
                    )}
                    {v.status === 'APPROVED' && (
                      <Confirm
                        label="Pause"
                        question={`Pause ${v.name}? Their future shifts are removed.`}
                        onConfirm={() => set(v.userId, 'INACTIVE')}
                      />
                    )}
                  </div>,
                ],
              }))}
            />
          )}
        </Loaded>
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Service hours</h2>
          <Button
            variant="secondary"
            disabled={!report.data?.data.length}
            onClick={() =>
              toCsvFile('service-hours.csv', [
                ['Name', 'Shifts', 'Hours'],
                ...report.data!.data.map((r) => [r.name, String(r.shifts), String(r.hours)]),
              ])
            }
          >
            Export CSV
          </Button>
        </div>
        <Loaded query={report} empty="No attendance has been recorded.">
          {(rows) => (
            <Table
              caption="Service hours"
              columns={['Name', 'Shifts', 'Hours']}
              rows={rows.map((r) => ({
                key: r.userId,
                cells: [<b key="n">{r.name}</b>, r.shifts, r.hours],
              }))}
            />
          )}
        </Loaded>
      </section>
    </>
  );
}

export default function VolunteerPage() {
  const { data: me } = useMe();
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const mine = useGet<Mine>('/volunteers/me');
  const opportunities = useGet<Opportunity[]>(`/volunteers/opportunities?when=${when}`);
  const departments = useGet<{ id: string; name: string; canManage: boolean }[]>('/departments');
  const action = useAction();
  const manage = Boolean(me?.permissions.includes('volunteers.manage'));
  const led = departments.data?.data.filter((d) => d.canManage) ?? [];
  const profile = mine.data?.data.profile;
  const specs: Spec[] = [
    { name: 'title', label: 'Title', required: true },
    { name: 'description', label: 'What volunteers will do', type: 'textarea', required: true },
    { name: 'location', label: 'Location', required: true },
    { name: 'startsAt', label: 'Starts', type: 'datetime-local', required: true },
    { name: 'endsAt', label: 'Ends', type: 'datetime-local', required: true },
    { name: 'places', label: 'Volunteers needed (empty for no limit)', type: 'number' },
    {
      name: 'departmentId',
      label: manage ? 'Department (optional)' : 'Department',
      type: 'select',
      required: !manage,
      options: led.map((d) => [d.id, d.name]),
    },
  ];

  return (
    <Page
      title="Volunteering"
      description="Sign up to serve, and see the hours you have given."
      actions={
        (manage || led.length > 0) && (
          <FormButton
            label="Add opportunity"
            specs={specs}
            request={(body) => ({ method: 'POST', path: '/volunteers/opportunities', body })}
          />
        )
      }
    >
      <Loaded query={mine}>
        {(m) => (
          <div className="grad-dusk on-ink relative flex flex-wrap items-center justify-between gap-4 overflow-hidden p-6 text-white sm:p-8 rounded-card">
            <div className="dots-light absolute inset-0 opacity-40" aria-hidden />
            <p className="relative max-w-md text-2xl font-medium">
              {!m.profile
                ? 'Join the volunteer team'
                : m.profile.status === 'APPROVED'
                  ? `You are an approved volunteer, with ${m.hours} service hours.`
                  : `Your registration is ${words(m.profile.status).toLowerCase()}.`}
            </p>
            <div className="relative [&>button]:bg-white [&>button]:text-ink [&>button]:shadow-none">
              <FormButton
                label={m.profile ? 'Update my details' : 'Register to volunteer'}
                variant="secondary"
                specs={profileSpecs}
                values={{ ...m.profile }}
                request={(body) => ({ method: 'POST', path: '/volunteers/me', body })}
              />
            </div>
          </div>
        )}
      </Loaded>
      <Tabs
        label="Which opportunities"
        value={when}
        onChange={setWhen}
        items={[
          ['upcoming', 'Upcoming'],
          ['past', 'Past'],
        ]}
      />
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">
          {when === 'upcoming' ? 'Opportunities' : 'Past opportunities'}
        </h2>
        <Loaded query={opportunities} empty="Nothing here yet.">
          {(list) => (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {list.map((o) => {
                const full = Boolean(o.places && o.filled >= o.places);
                return (
                  <article
                    key={o.id}
                    data-reveal
                    className="grid min-w-0 content-start gap-3 border border-line bg-bg p-5 rounded-card"
                  >
                    <h3 className="text-lg font-bold">
                      {o.title} {o.cancelledAt && <Badge tone="danger">Cancelled</Badge>}
                    </h3>
                    <p className="text-sm text-muted">
                      {formatDateTime(o.startsAt)}, {o.location}
                    </p>
                    <p className="whitespace-pre-line">{o.description}</p>
                    <p className="text-sm font-medium">
                      {o.filled} signed up{o.places ? ` of ${o.places} needed` : ''}
                    </p>
                    {o.places && (
                      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                        <div
                          className="h-full rounded-full bg-chart"
                          style={{ width: `${Math.min(100, (o.filled / o.places) * 100)}%` }}
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                      {!o.cancelledAt &&
                        when === 'upcoming' &&
                        (o.joined ? (
                          <Confirm
                            label="Leave shift"
                            question="Give up your place on this shift?"
                            onConfirm={() =>
                              action.mutate({
                                method: 'DELETE',
                                path: `/volunteers/opportunities/${o.id}/signup`,
                              })
                            }
                          />
                        ) : (
                          profile?.status === 'APPROVED' && (
                            <Button
                              disabled={full || action.isPending}
                              onClick={() =>
                                action.mutate({
                                  method: 'POST',
                                  path: `/volunteers/opportunities/${o.id}/signup`,
                                })
                              }
                            >
                              {full ? 'Full' : 'Sign up'}
                            </Button>
                          )
                        ))}
                      {o.canManage && (
                        <>
                          <Link
                            href={`/dashboard/volunteer/${o.id}`}
                            className={buttonClass('secondary')}
                          >
                            Volunteers and attendance
                          </Link>
                          {!o.cancelledAt && (
                            <>
                              <FormButton
                                label="Edit"
                                title="Edit opportunity"
                                variant="secondary"
                                specs={specs}
                                values={{ ...o }}
                                request={(body) => ({
                                  method: 'PATCH',
                                  path: `/volunteers/opportunities/${o.id}`,
                                  body,
                                })}
                              />
                              <Confirm
                                label="Cancel shift"
                                question="Everyone signed up is told. This cannot be undone."
                                onConfirm={() =>
                                  action.mutate({
                                    method: 'POST',
                                    path: `/volunteers/opportunities/${o.id}/cancel`,
                                  })
                                }
                              />
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Loaded>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">My participation</h2>
        <Loaded query={mine}>
          {(m) =>
            m.shifts.length === 0 ? (
              <p className="border border-dashed border-line-strong p-6 text-muted rounded-card">
                Your shifts will appear here.
              </p>
            ) : (
              <Table
                caption="My participation"
                columns={['Shift', 'When', 'Outcome']}
                rows={m.shifts.map((s) => ({
                  key: s.id,
                  cells: [
                    <b key="t">{s.title}</b>,
                    formatDateTime(s.startsAt),
                    s.cancelled
                      ? 'Cancelled'
                      : s.status === 'ATTENDED'
                        ? `${s.hours} hours`
                        : words(s.status),
                  ],
                }))}
              />
            )
          }
        </Loaded>
      </section>
      {manage && <Volunteers />}
    </Page>
  );
}
