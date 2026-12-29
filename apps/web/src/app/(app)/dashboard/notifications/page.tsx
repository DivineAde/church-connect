'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, Card } from '@churchconnect/ui';
import Link from 'next/link';
import { useState } from 'react';
import { Loaded, Page, Pager, Row, Rows, useAction, useGet, words } from '@/features/admin/kit';

interface Notice {
  id: string;
  category: string;
  title: string;
  path: string;
  readAt: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const list = useGet<Notice[]>(`/notifications?page=${page}`);
  const preferences = useGet<{ category: string; email: boolean }[]>('/notifications/preferences');
  const action = useAction();
  const post = (path: string, body?: unknown) => action.mutate({ method: 'POST', path, body });

  return (
    <Page
      title="Notifications"
      actions={
        <Button variant="secondary" onClick={() => post('/notifications/read-all')}>
          Mark all as read
        </Button>
      }
    >
      <Loaded query={list} empty="You have no notifications yet.">
        {(rows) => (
          <Rows>
            {rows.map((n) => (
              <Row key={n.id}>
                <div className="min-w-0 flex-1">
                  <Link
                    href={n.path}
                    onClick={() => !n.readAt && post(`/notifications/${n.id}/read`)}
                    className="font-semibold text-brand underline"
                  >
                    {n.title}
                  </Link>{' '}
                  {!n.readAt && <Badge tone="ok">New</Badge>}
                  <p className="text-sm text-muted">
                    {words(n.category)}, {formatDateTime(n.createdAt)}
                  </p>
                </div>
                {!n.readAt && (
                  <Button variant="secondary" onClick={() => post(`/notifications/${n.id}/read`)}>
                    Mark as read
                  </Button>
                )}
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
      <Pager page={page} pages={list.data?.meta?.totalPages} onPage={setPage} />
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">Also email me about</h2>
        <p className="text-muted">
          Notices always appear here. Account emails such as password reset are always sent.
        </p>
        <Loaded query={preferences}>
          {(rows) => (
            <Card className="grid gap-1 sm:grid-cols-2">
              {rows.map((p) => (
                <label key={p.category} className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-5 accent-brand"
                    checked={p.email}
                    disabled={action.isPending}
                    onChange={(e) =>
                      post('/notifications/preferences', {
                        category: p.category,
                        email: e.target.checked,
                      })
                    }
                  />
                  {words(p.category)}
                </label>
              ))}
            </Card>
          )}
        </Loaded>
      </section>
    </Page>
  );
}
