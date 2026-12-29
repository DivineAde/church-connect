'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button } from '@churchconnect/ui';
import { useState } from 'react';
import { Loaded, Page, Pager, Row, Rows, useAction, useGet, words } from '@/features/admin/kit';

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
    <Page title="Email delivery">
      <Loaded query={list} empty="No emails yet.">
        {(rows) => (
          <Rows>
            {rows.map((d) => (
              <Row key={d.id}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold break-words">{d.subject}</p>
                  <p className="text-sm break-all text-muted">
                    {d.to}, {formatDateTime(d.createdAt)}, attempts: {d.attempts}
                  </p>
                </div>
                <Badge tone={d.status === 'SENT' ? 'ok' : 'plain'}>{words(d.status)}</Badge>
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
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
      <Pager page={page} pages={list.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
