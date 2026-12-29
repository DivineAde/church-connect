'use client';

import { Button, Card } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import { day, FormButton, Loaded, Page, useAction, useGet, words } from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { History } from '@/features/pastoral/specs';

interface Detail {
  title: string;
  description: string;
  category: string;
  status: string;
  anonymous: boolean;
  createdAt: string;
  assignedToId: string | null;
  requester: { name: string; contact: string | null } | null;
  mine: boolean;
  canUpdate: boolean;
  history: { id: string; action: string; at: string; by: string | null }[];
}

export default function PrayerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: me } = useMe();
  const assigns = Boolean(me?.permissions.includes('prayer_requests.assign'));
  const query = useGet<Detail>(`/prayer-requests/${id}`);
  const team = useGet<{ id: string; name: string }[]>('/prayer-requests/team', assigns);
  const action = useAction();

  return (
    <Loaded query={query}>
      {(r) => (
        <Page
          title={r.title}
          actions={
            assigns && (
              <FormButton
                label="Assign"
                title="Assign to the prayer team"
                specs={[
                  {
                    name: 'userId',
                    label: 'Person',
                    type: 'select',
                    required: true,
                    options: team.data?.data.map((u) => [u.id, u.name]),
                  },
                ]}
                values={{ userId: r.assignedToId }}
                request={(body) => ({
                  method: 'POST',
                  path: `/prayer-requests/${id}/assign`,
                  body,
                })}
              />
            )
          }
        >
          <Card className="grid gap-3">
            <p className="text-muted">
              {words(r.category)}, {day(r.createdAt)}, {words(r.status).toLowerCase()}
            </p>
            <p className="max-w-prose whitespace-pre-line">{r.description}</p>
            <p className="text-sm text-muted">
              {r.anonymous
                ? 'Sent anonymously'
                : r.requester
                  ? `From ${r.requester.name}${r.requester.contact ? `, ${r.requester.contact}` : ''}`
                  : 'No name given'}
            </p>
            {assigns && (
              <p className="text-sm text-muted">
                Assigned to:{' '}
                {team.data?.data.find((u) => u.id === r.assignedToId)?.name ?? 'No one yet'}
              </p>
            )}
          </Card>
          {r.canUpdate && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Update status">
              {['ACKNOWLEDGED', 'PRAYING', 'COMPLETED'].map((s) => (
                <Button
                  key={s}
                  variant="secondary"
                  disabled={action.isPending || r.status === s}
                  onClick={() =>
                    action.mutate({
                      method: 'POST',
                      path: `/prayer-requests/${id}/status`,
                      body: { status: s },
                    })
                  }
                >
                  Mark as {words(s).toLowerCase()}
                </Button>
              ))}
            </div>
          )}
          <History items={r.history} />
        </Page>
      )}
    </Loaded>
  );
}
