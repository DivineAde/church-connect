'use client';

import { Badge } from '@churchconnect/ui';
import Link from 'next/link';
import { useState } from 'react';
import {
  day,
  FormButton,
  Loaded,
  Page,
  Pager,
  Row,
  Rows,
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
    <Rows>
      {items.map((r) => (
        <Row key={r.id}>
          <div>
            <Link
              href={`/dashboard/welfare/${r.id}`}
              className="font-semibold text-brand underline"
            >
              {words(r.type)}
              {staff && `, ${r.contactName}`}
            </Link>
            <p className="text-sm text-muted">{day(r.createdAt)}</p>
          </div>
          <Badge
            tone={['APPROVED', 'IN_PROGRESS', 'FULFILLED'].includes(r.status) ? 'ok' : 'plain'}
          >
            {words(r.status)}
          </Badge>
        </Row>
      ))}
    </Rows>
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
      <p className="max-w-prose text-muted">
        Requests are confidential. Only the welfare approver and the officer assigned to you can
        read them.
      </p>
      {staff && (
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
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {words(s)} ({summary.data?.data.status[s] ?? 0})
                  </option>
                ))}
              </select>
            </label>
          </div>
          {summary.data && Object.keys(summary.data.data.type).length > 0 && (
            <p className="text-sm text-muted">
              By kind:{' '}
              {Object.entries(summary.data.data.type)
                .map(([k, n]) => `${words(k).toLowerCase()} ${n}`)
                .join(', ')}
            </p>
          )}
          <Loaded query={all} empty="No requests here.">
            {(list) => <List items={list} staff />}
          </Loaded>
          <Pager page={page} pages={all.data?.meta?.totalPages} onPage={setPage} />
        </section>
      )}
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">My requests</h2>
        <Loaded query={mine} empty="You have not asked for help.">
          {(list) => <List items={list} />}
        </Loaded>
      </section>
    </Page>
  );
}
