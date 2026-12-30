'use client';

import { formatDateTime } from '@churchconnect/shared';
import { useDeferredValue, useState } from 'react';
import { actionName } from '@/features/admin/action-name';
import { Loaded, Page, Pager, SearchInput, Table, useGet } from '@/features/admin/kit';

interface Entry {
  id: string;
  action: string;
  at: string;
  by: string | null;
}

export default function AuditPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const term = useDeferredValue(search.trim());
  const log = useGet<Entry[]>(
    `/audit?${new URLSearchParams({ page: String(page), limit: '30', search: term })}`,
  );
  return (
    <Page
      title="Audit log"
      description="Who did what, and when. Prayer, counselling and welfare activity is visible only to a super administrator."
    >
      <SearchInput
        label="Filter by action, for example users or auth"
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
      />
      <Loaded query={log} empty="No entries match.">
        {(rows) => (
          <Table
            caption="Audit log"
            columns={['Action', 'By', 'When']}
            rows={rows.map((r) => ({
              key: r.id,
              cells: [
                <span key="a" className="font-bold">
                  {actionName(r.action)}
                </span>,
                r.by ?? 'System or visitor',
                formatDateTime(r.at),
              ],
            }))}
          />
        )}
      </Loaded>
      <Pager page={page} pages={log.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
