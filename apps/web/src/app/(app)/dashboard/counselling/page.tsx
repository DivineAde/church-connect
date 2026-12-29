'use client';

import { useState } from 'react';
import { FormButton, Loaded, Page, Pager, useGet, words } from '@/features/admin/kit';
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
      actions={
        <FormButton
          label="Request counselling"
          action="Send request"
          specs={counsellingSpecs}
          request={(body) => ({ method: 'POST', path: '/counselling', body })}
        />
      }
    >
      <p className="max-w-prose text-muted">
        Your reason is seen by the pastor who assigns requests and by your counsellor. Emails never
        include it.
      </p>
      {staff && (
        <>
          <section className="grid gap-3">
            <h2 className="text-xl font-bold">Schedule</h2>
            <Loaded query={summary}>
              {(s) =>
                s.upcoming.length ? (
                  <Appointments items={s.upcoming} staff />
                ) : (
                  <p className="text-muted">No confirmed appointments coming up.</p>
                )
              }
            </Loaded>
          </section>
          <section className="grid gap-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-xl font-bold">Requests</h2>
              <label className="grid gap-1">
                <span className="text-sm font-medium">Status</span>
                <select
                  className="min-h-11 rounded-lg border border-line-strong bg-bg px-3"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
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
                </select>
              </label>
            </div>
            <Loaded query={all} empty="No requests here.">
              {(list) => <Appointments items={list} staff />}
            </Loaded>
            <Pager page={page} pages={all.data?.meta?.totalPages} onPage={setPage} />
          </section>
        </>
      )}
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">My appointments</h2>
        <Loaded query={mine} empty="You have not requested counselling.">
          {(list) => <Appointments items={list} />}
        </Loaded>
      </section>
    </Page>
  );
}
