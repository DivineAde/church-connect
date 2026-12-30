'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Button } from '@churchconnect/ui';
import { useState } from 'react';
import { Loaded, Page, Pager, Status, Table, useAction, useGet } from '@/features/admin/kit';

interface Delivery {
  id: string;
  to: string;
  subject: string;
  status: string;
  attempts: number;
  createdAt: string;
}

export default function EmailPage() {
  const [page, setPage] = useState(1);
  const list = useGet<Delivery[]>(`/notifications/deliveries?page=${page}`);
  const action = useAction();
  return (
    <Page title="Email delivery" description="Every message the system has tried to send.">
      <Loaded query={list} empty="No emails yet.">
        {(rows) => (
          <Table
            caption="Email delivery"
            columns={['Subject', 'To', 'Queued', 'Attempts', 'Status']}
            rows={rows.map((d) => ({
              key: d.id,
              cells: [
                <span key="s" className="font-bold">
                  {d.subject}
                </span>,
                <span key="t" className="break-all">
                  {d.to}
                </span>,
                formatDateTime(d.createdAt),
                d.attempts,
                <div key="x" className="flex flex-wrap items-center gap-2">
                  <Status value={d.status} />
                  {d.status === 'FAILED' && (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        action.mutate({
                          method: 'POST',
                          path: `/notifications/deliveries/${d.id}/retry`,
                        })
                      }
                    >
                      Send again
                    </Button>
                  )}
                </div>,
              ],
            }))}
          />
        )}
      </Loaded>
      <Pager page={page} pages={list.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
