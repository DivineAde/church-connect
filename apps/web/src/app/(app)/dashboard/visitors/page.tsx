'use client';

import { Badge, Field } from '@churchconnect/ui';
import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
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
      <p className="text-muted">
        Guests can also register themselves at{' '}
        <Link href="/visit" className="text-brand underline">
          /visit
        </Link>
        .
      </p>
      {canList && (
        <>
          <Field
            label="Search name, phone or email"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Loaded query={visitors} empty="No visitors to show.">
            {(list) => (
              <Rows>
                {list.map((v) => (
                  <Row key={v.id}>
                    <div>
                      <Link
                        href={`/dashboard/visitors/${v.id}`}
                        className="font-semibold text-brand underline"
                      >
                        {v.firstName} {v.lastName}
                      </Link>
                      <p className="text-sm text-muted">
                        First visit {day(v.firstVisit)}
                        {v.phone && `, ${v.phone}`}
                      </p>
                    </div>
                    <Badge tone={v.status === 'CONVERTED' ? 'ok' : 'plain'}>
                      {words(v.status)}
                    </Badge>
                  </Row>
                ))}
              </Rows>
            )}
          </Loaded>
          <Pager page={page} pages={visitors.data?.meta?.totalPages} onPage={setPage} />
        </>
      )}
    </Page>
  );
}
