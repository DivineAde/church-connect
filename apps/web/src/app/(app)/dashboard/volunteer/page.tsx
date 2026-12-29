'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, Card } from '@churchconnect/ui';
import Link from 'next/link';
import { useState } from 'react';
import {
  Confirm,
  FormButton,
  Loaded,
  Page,
  Row,
  Rows,
  type Spec,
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
        <h2 className="text-xl font-bold">Volunteers</h2>
        <Loaded query={list} empty="Nobody has registered yet.">
          {(rows) => (
            <Rows>
              {rows.map((v) => (
                <Row key={v.userId}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {v.name}{' '}
                      <Badge tone={v.status === 'APPROVED' ? 'ok' : 'plain'}>
                        {words(v.status)}
                      </Badge>
                    </p>
                    <p className="text-sm text-muted">
                      {v.phone}, free: {v.availability}
                    </p>
                    <p className="text-sm">
                      {v.skills}
                      {v.interests && `. Interested in: ${v.interests}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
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
                  </div>
                </Row>
              ))}
            </Rows>
          )}
        </Loaded>
      </section>
      <section className="grid justify-items-start gap-3">
        <h2 className="text-xl font-bold">Service hours</h2>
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
        <div className="w-full">
          <Loaded query={report} empty="No attendance has been recorded.">
            {(rows) => (
              <Rows>
                {rows.map((r) => (
                  <Row key={r.userId}>
                    <span>{r.name}</span>
                    <span className="text-muted">
                      {r.shifts} {r.shifts === 1 ? 'shift' : 'shifts'}, {r.hours} hours
                    </span>
                  </Row>
                ))}
              </Rows>
            )}
          </Loaded>
        </div>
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
      actions={
        <>
          <Button
            variant="secondary"
            onClick={() => setWhen(when === 'upcoming' ? 'past' : 'upcoming')}
          >
            {when === 'upcoming' ? 'Show past' : 'Show upcoming'}
          </Button>
          {(manage || led.length > 0) && (
            <FormButton
              label="Add opportunity"
              specs={specs}
              request={(body) => ({ method: 'POST', path: '/volunteers/opportunities', body })}
            />
          )}
        </>
      }
    >
      <Loaded query={mine}>
        {(m) => (
          <Card className="grid justify-items-start gap-2">
            <p className="font-semibold">
              {!m.profile
                ? 'Join the volunteer team'
                : m.profile.status === 'APPROVED'
                  ? `You are an approved volunteer, with ${m.hours} service hours.`
                  : `Your registration is ${words(m.profile.status).toLowerCase()}.`}
            </p>
            <FormButton
              label={m.profile ? 'Update my details' : 'Register to volunteer'}
              variant={m.profile ? 'secondary' : 'primary'}
              specs={profileSpecs}
              values={{ ...m.profile }}
              request={(body) => ({ method: 'POST', path: '/volunteers/me', body })}
            />
          </Card>
        )}
      </Loaded>
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">
          {when === 'upcoming' ? 'Opportunities' : 'Past opportunities'}
        </h2>
        <Loaded query={opportunities} empty="Nothing here yet.">
          {(list) => (
            <div className="grid gap-4">
              {list.map((o) => {
                const full = Boolean(o.places && o.filled >= o.places);
                return (
                  <Card key={o.id} className="grid gap-2">
                    <h3 className="text-lg font-bold">
                      {o.title} {o.cancelledAt && <Badge>Cancelled</Badge>}
                    </h3>
                    <p className="text-muted">
                      {formatDateTime(o.startsAt)}, {o.location}
                    </p>
                    <p className="whitespace-pre-line">{o.description}</p>
                    <p className="text-sm text-muted">
                      {o.filled} signed up{o.places ? ` of ${o.places} needed` : ''}
                    </p>
                    <div className="flex flex-wrap gap-2">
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
                            className="inline-flex min-h-11 items-center px-2 text-brand underline"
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
                  </Card>
                );
              })}
            </div>
          )}
        </Loaded>
      </section>
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">My participation</h2>
        <Loaded query={mine}>
          {(m) =>
            m.shifts.length === 0 ? (
              <p className="text-muted">Your shifts will appear here.</p>
            ) : (
              <Rows>
                {m.shifts.map((s) => (
                  <Row key={s.id}>
                    <span>
                      {s.title}
                      <span className="block text-sm text-muted">{formatDateTime(s.startsAt)}</span>
                    </span>
                    <span className="text-muted">
                      {s.cancelled
                        ? 'Cancelled'
                        : s.status === 'ATTENDED'
                          ? `${s.hours} hours`
                          : words(s.status)}
                    </span>
                  </Row>
                ))}
              </Rows>
            )
          }
        </Loaded>
      </section>
      {manage && <Volunteers />}
    </Page>
  );
}
