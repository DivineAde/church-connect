'use client';

import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
import {
  Avatar,
  day,
  FormButton,
  Loaded,
  Page,
  Pager,
  rowLink,
  SearchInput,
  Status,
  Table,
  useGet,
} from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { visitorSpecs } from './specs';

interface Visitor {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  status: string;
  firstVisit: string;
}

export default function VisitorsPage() {
  const { data: me } = useMe();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const term = useDeferredValue(search.trim());
  const canList = Boolean(
    me?.permissions.some((p) => p === 'visitors.manage' || p === 'visitors.follow_up'),
  );
  const visitors = useGet<Visitor[]>(
    `/visitors?${new URLSearchParams({ page: String(page), search: term })}`,
    canList,
  );

  return (
    <Page
      title="Visitors"
      description={
        <>
          Guests can also register themselves at{' '}
          <Link href="/visit" className="text-brand underline">
            /visit
          </Link>
          .
        </>
      }
      actions={
        me?.permissions.includes('visitors.create') && (
          <FormButton
            label="Register visitor"
            specs={visitorSpecs}
            request={(body) => ({ method: 'POST', path: '/visitors', body })}
          />
        )
      }
    >
      {canList && (
        <>
          <SearchInput
            label="Search name, phone or email"
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
          />
          <Loaded query={visitors} empty="No visitors to show.">
            {(list) => (
              <Table
                caption="Visitors"
                columns={['Name', 'First visit', 'Phone', 'Status']}
                rows={list.map((v) => ({
                  key: v.id,
                  cells: [
                    <Link key="n" href={`/dashboard/visitors/${v.id}`} className={rowLink}>
                      <Avatar name={`${v.firstName} ${v.lastName}`} className="size-9" />
                      {v.firstName} {v.lastName}
                    </Link>,
                    day(v.firstVisit),
                    v.phone,
                    <Status key="s" value={v.status} />,
                  ],
                }))}
              />
            )}
          </Loaded>
          <Pager page={page} pages={visitors.data?.meta?.totalPages} onPage={setPage} />
        </>
      )}
    </Page>
  );
}
