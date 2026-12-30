'use client';

import { Badge } from '@churchconnect/ui';
import { LifeBuoy } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  day,
  FormButton,
  Loaded,
  Page,
  Pager,
  rowLink,
  Select,
  Stat,
  Stats,
  Status,
  Table,
  useGet,
  words,
} from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { welfareSpecs } from '@/features/community/specs';

interface Request {
  id: string;
  type: string;
  status: string;
  contactName: string;
  createdAt: string;
}

const STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'VERIFIED',
  'APPROVED',
  'REJECTED',
  'IN_PROGRESS',
  'FULFILLED',
  'CLOSED',
];

function List({ items, staff }: { items: Request[]; staff?: boolean }) {
  return (
    <Table
      caption="Welfare requests"
      columns={[staff ? 'Kind and person' : 'Kind', 'Sent', 'Status']}
      rows={items.map((r) => ({
        key: r.id,
        cells: [
          <Link key="t" href={`/dashboard/welfare/${r.id}`} className={rowLink}>
            {words(r.type)}
            {staff && `, ${r.contactName}`}
          </Link>,
          day(r.createdAt),
          <Status key="s" value={r.status} />,
        ],
      }))}
    />
  );
}

export default function WelfarePage() {
  const { data: me } = useMe();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const staff = Boolean(
    me?.permissions.some((p) => p === 'welfare.manage' || p === 'welfare.approve'),
  );
  const mine = useGet<Request[]>('/welfare/mine');
  const all = useGet<Request[]>(`/welfare?page=${page}${status && `&status=${status}`}`, staff);
  const summary = useGet<{ status: Record<string, number>; type: Record<string, number> }>(
    '/welfare/summary',
    staff,
  );

  return (
    <Page
      title="Welfare"
      description="Requests are confidential. Only the welfare approver and the officer assigned to you can read them."
      actions={
        <FormButton
          label="Ask for help"
          action="Send request"
          specs={welfareSpecs}
          values={{ contactName: me?.name }}
          request={(body) => ({ method: 'POST', path: '/welfare', body })}
        />
      }
    >
      {staff && (
        <>
          <Stats>
            {['SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS', 'FULFILLED'].map((s) => (
              <Stat
                key={s}
                label={words(s)}
                value={summary.data?.data.status[s] ?? 0}
                icon={LifeBuoy}
              />
            ))}
          </Stats>
          {summary.data && Object.keys(summary.data.data.type).length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
              By kind:
              {Object.entries(summary.data.data.type).map(([k, n]) => (
                <Badge key={k}>
                  {words(k)} {n}
                </Badge>
              ))}
            </p>
          )}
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
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {words(s)} ({summary.data?.data.status[s] ?? 0})
                  </option>
                ))}
              </Select>
            </div>
            <Loaded query={all} empty="No requests here.">
              {(list) => <List items={list} staff />}
            </Loaded>
            <Pager page={page} pages={all.data?.meta?.totalPages} onPage={setPage} />
          </section>
        </>
      )}
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">My requests</h2>
        <Loaded query={mine} empty="You have not asked for help.">
          {(list) => <List items={list} />}
        </Loaded>
      </section>
    </Page>
  );
}
