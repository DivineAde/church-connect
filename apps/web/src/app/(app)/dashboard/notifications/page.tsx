'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, cn } from '@churchconnect/ui';
import { Bell, CheckCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  Loaded,
  Page,
  Pager,
  Panel,
  Row,
  Rows,
  Split,
  Switch,
  useAction,
  useGet,
  words,
} from '@/features/admin/kit';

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
          <CheckCheck className="size-4" aria-hidden />
          Mark all as read
        </Button>
      }
    >
      <Split
        aside={
          <Panel
            title="Also email me about"
            description="Notices always appear here. Account emails such as password reset are always sent."
          >
            <Loaded query={preferences}>
              {(rows) => (
                <div className="divide-y divide-line">
                  {rows.map((p) => (
                    <Switch
                      key={p.category}
                      label={words(p.category)}
                      checked={p.email}
                      disabled={action.isPending}
                      onChange={(email) =>
                        post('/notifications/preferences', { category: p.category, email })
                      }
                    />
                  ))}
                </div>
              )}
            </Loaded>
          </Panel>
        }
      >
        <Loaded query={list} empty="You have no notifications yet.">
          {(rows) => (
            <Rows>
              {rows.map((n) => (
                <Row key={n.id}>
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center',
                      n.readAt
                        ? 'rounded-tile bg-surface text-muted'
                        : 'rounded-tile bg-chart text-white',
                    )}
                    aria-hidden
                  >
                    <Bell className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={n.path}
                      onClick={() => !n.readAt && post(`/notifications/${n.id}/read`)}
                      className="font-bold underline-offset-4 hover:underline"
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
      </Split>
    </Page>
  );
}
