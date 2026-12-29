'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Field } from '@churchconnect/ui';
import { useDeferredValue, useState } from 'react';
import { actionName } from '@/features/admin/action-name';
import { Loaded, Page, Pager, Row, Rows, useGet } from '@/features/admin/kit';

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
    <Page title="Audit log">
      <p className="max-w-prose text-muted">
        Who did what, and when. Prayer, counselling and welfare activity is visible only to a super
        administrator.
      </p>
      <Field
        label="Filter by action, for example users or auth"
        type="search"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      <Loaded query={log} empty="No entries match.">
        {(rows) => (
          <Rows>
            {rows.map((r) => (
              <Row key={r.id}>
                <div>
                  <p className="font-medium">{actionName(r.action)}</p>
                  <p className="text-sm text-muted">{r.by ?? 'System or visitor'}</p>
                </div>
                <span className="text-sm text-muted">{formatDateTime(r.at)}</span>
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
      <Pager page={page} pages={log.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
