'use client';

import { CalendarClock } from 'lucide-react';
import { useState } from 'react';
import {
  FormButton,
  Loaded,
  Page,
  Pager,
  Select,
  Stat,
  Stats,
  useGet,
  words,
} from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { type Appointment, Appointments } from '@/features/pastoral/appointments';
import { counsellingSpecs } from '@/features/pastoral/specs';

export default function CounsellingPage() {
  const { data: me } = useMe();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const staff = Boolean(me?.permissions.includes('counselling.manage'));
  const mine = useGet<Appointment[]>('/counselling/mine');
  const all = useGet<Appointment[]>(
    `/counselling?page=${page}${status && `&status=${status}`}`,
    staff,
  );
  const summary = useGet<{ counts: Record<string, number>; upcoming: Appointment[] }>(
    '/counselling/summary',
    staff,
  );

  return (
    <Page
      title="Counselling"
      description="Your reason is seen by the pastor who assigns requests and by your counsellor. Emails never include it."
      actions={
        <FormButton
          label="Request counselling"
          action="Send request"
          specs={counsellingSpecs}
          request={(body) => ({ method: 'POST', path: '/counselling', body })}
        />
      }
    >
      {staff && (
        <>
          <Stats>
            {['PENDING', 'APPROVED', 'SCHEDULED', 'COMPLETED'].map((s) => (
              <Stat
                key={s}
                label={s === 'APPROVED' ? 'New time suggested' : words(s)}
                value={summary.data?.data.counts[s] ?? 0}
                icon={CalendarClock}
              />
            ))}
          </Stats>
          <section className="grid gap-3">
            <h2 className="text-lg font-bold">Schedule</h2>
            <Loaded query={summary}>
              {(s) =>
                s.upcoming.length ? (
                  <Appointments items={s.upcoming} staff />
                ) : (
                  <p className="border border-dashed border-line-strong p-6 text-muted rounded-card">
                    No confirmed appointments coming up.
                  </p>
                )
              }
            </Loaded>
          </section>
          <section className="grid gap-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-lg font-bold">Requests</h2>
              <Select
                label="Status"
                className="min-w-56"
                value={status}
                onChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
              >
                <option value="">All</option>
                {['PENDING', 'APPROVED', 'SCHEDULED', 'COMPLETED', 'DECLINED', 'CANCELLED'].map(
                  (s) => (
                    <option key={s} value={s}>
                      {s === 'APPROVED' ? 'New time suggested' : words(s)} (
                      {summary.data?.data.counts[s] ?? 0})
                    </option>
                  ),
                )}
              </Select>
            </div>
            <Loaded query={all} empty="No requests here.">
              {(list) => <Appointments items={list} staff />}
            </Loaded>
            <Pager page={page} pages={all.data?.meta?.totalPages} onPage={setPage} />
          </section>
        </>
      )}
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">My appointments</h2>
        <Loaded query={mine} empty="You have not requested counselling.">
          {(list) => <Appointments items={list} />}
        </Loaded>
      </section>
    </Page>
  );
}
