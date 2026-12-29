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
import { prayerSpecs } from '@/features/pastoral/specs';

interface Request {
  id: string;
  title: string;
  category: string;
  status: string;
  visibility: string;
  anonymous: boolean;
  createdAt: string;
  assignedToId: string | null;
}

const STATUSES = ['PENDING', 'ACKNOWLEDGED', 'PRAYING', 'COMPLETED'];

function List({ items }: { items: Request[] }) {
  return (
    <Rows>
      {items.map((r) => (
        <Row key={r.id}>
          <div>
            <Link href={`/dashboard/prayer/${r.id}`} className="font-semibold text-brand underline">
              {r.title}
            </Link>
            <p className="text-sm text-muted">
              {words(r.category)}, {day(r.createdAt)},{' '}
              {r.visibility === 'PRIVATE' ? 'private' : 'prayer team'}
              {r.anonymous && ', anonymous'}
            </p>
          </div>
          <Badge tone={r.status === 'PENDING' ? 'plain' : 'ok'}>{words(r.status)}</Badge>
        </Row>
      ))}
    </Rows>
  );
}

export default function PrayerPage() {
  const { data: me } = useMe();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const team = Boolean(me?.permissions.includes('prayer_requests.read'));
  const mine = useGet<Request[]>('/prayer-requests/mine');
  const all = useGet<Request[]>(
    `/prayer-requests?page=${page}${status && `&status=${status}`}`,
    team,
  );
  const counts = useGet<Record<string, number>>('/prayer-requests/summary', team);

  return (
    <Page
      title="Prayer"
      actions={
        <FormButton
          label="Ask for prayer"
          action="Send request"
          specs={prayerSpecs}
          request={(body) => ({ method: 'POST', path: '/prayer-requests', body })}
        />
      }
    >
      <p className="max-w-prose text-muted">
        Only pastoral leaders and the person they assign can read a request, unless you share it
        with the prayer team.
      </p>
      {team && (
        <section className="grid gap-3">
          <h2 className="text-xl font-bold">Incoming requests</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {['', ...STATUSES].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
                className="min-h-11 rounded-lg border border-line-strong bg-bg px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
              >
                {s ? `${words(s)} (${counts.data?.data[s] ?? 0})` : 'All'}
              </button>
            ))}
          </div>
          <Loaded query={all} empty="No requests here.">
            {(list) => <List items={list} />}
          </Loaded>
          <Pager page={page} pages={all.data?.meta?.totalPages} onPage={setPage} />
        </section>
      )}
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">My requests</h2>
        <Loaded query={mine} empty="You have not asked for prayer yet.">
          {(list) => <List items={list} />}
        </Loaded>
      </section>
    </Page>
  );
}
