'use client';

import { Button } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  day,
  FormButton,
  Loaded,
  Page,
  Panel,
  Split,
  Status,
  useAction,
  useGet,
  words,
} from '@/features/admin/kit';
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
          back={['/dashboard/prayer', 'Prayer']}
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
          <Split
            aside={
              <>
                <Panel title="Care">
                  <div className="grid gap-3">
                    <p className="flex items-center justify-between gap-3 text-sm">
                      Status
                      <Status value={r.status} />
                    </p>
                    {assigns && (
                      <p className="flex justify-between gap-3 text-sm">
                        Assigned to
                        <span className="font-medium">
                          {team.data?.data.find((u) => u.id === r.assignedToId)?.name ??
                            'No one yet'}
                        </span>
                      </p>
                    )}
                    {r.canUpdate && (
                      <div className="grid gap-2" role="group" aria-label="Update status">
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
                  </div>
                </Panel>
                <History items={r.history} />
              </>
            }
          >
            <Panel title="The request" description={`${words(r.category)}, ${day(r.createdAt)}`}>
              <p className="max-w-prose text-lg leading-relaxed whitespace-pre-line">
                {r.description}
              </p>
              <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
                {r.anonymous
                  ? 'Sent anonymously'
                  : r.requester
                    ? `From ${r.requester.name}${r.requester.contact ? `, ${r.requester.contact}` : ''}`
                    : 'No name given'}
              </p>
            </Panel>
          </Split>
        </Page>
      )}
    </Loaded>
  );
}
