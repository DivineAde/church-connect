'use client';

import { HandHeart } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  day,
  FormButton,
  Loaded,
  Page,
  Pager,
  rowLink,
  Stat,
  Stats,
  Status,
  Table,
  Tabs,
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
    <Table
      caption="Prayer requests"
      columns={['Request', 'Category', 'Sent', 'Who can read', 'Status']}
      rows={items.map((r) => ({
        key: r.id,
        cells: [
          <Link key="t" href={`/dashboard/prayer/${r.id}`} className={rowLink}>
            {r.title}
          </Link>,
          words(r.category),
          day(r.createdAt),
          `${r.visibility === 'PRIVATE' ? 'Private' : 'Prayer team'}${r.anonymous ? ', anonymous' : ''}`,
          <Status key="s" value={r.status} />,
        ],
      }))}
    />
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
      description="Only pastoral leaders and the person they assign can read a request, unless you share it with the prayer team."
      actions={
        <FormButton
          label="Ask for prayer"
          action="Send request"
          specs={prayerSpecs}
          request={(body) => ({ method: 'POST', path: '/prayer-requests', body })}
        />
      }
    >
      {team && (
        <section className="grid gap-3">
          <h2 className="text-lg font-bold">Incoming requests</h2>
          <Stats>
            {STATUSES.map((s) => (
              <Stat key={s} label={words(s)} value={counts.data?.data[s] ?? 0} icon={HandHeart} />
            ))}
          </Stats>
          <Tabs
            label="Filter by status"
            value={status}
            onChange={(s) => {
              setStatus(s);
              setPage(1);
            }}
            items={['', ...STATUSES].map((s) => [s, s ? words(s) : 'All'])}
          />
          <Loaded query={all} empty="No requests here.">
            {(list) => <List items={list} />}
          </Loaded>
          <Pager page={page} pages={all.data?.meta?.totalPages} onPage={setPage} />
        </section>
      )}
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">My requests</h2>
        <Loaded query={mine} empty="You have not asked for prayer yet.">
          {(list) => <List items={list} />}
        </Loaded>
      </section>
    </Page>
  );
}
