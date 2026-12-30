'use client';

import { Documents } from '@/features/files/files';
import { Button } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  Confirm,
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
import { History } from '@/features/pastoral/specs';

interface Detail {
  type: string;
  status: string;
  contactName: string;
  contactPhone: string;
  details: string;
  createdAt: string;
  officerId: string | null;
  mine: boolean;
  canAssign: boolean;
  canNote: boolean;
  canWithdraw: boolean;
  next: string[];
  notes: { id: string; body: string; at: string; by: string | null }[];
  history: { id: string; action: string; at: string; by: string | null }[];
}

const LABELS: Record<string, string> = {
  VERIFIED: 'Mark as verified',
  APPROVED: 'Approve',
  REJECTED: 'Reject',
  IN_PROGRESS: 'Start helping',
  FULFILLED: 'Mark as fulfilled',
  CLOSED: 'Close',
};

export default function WelfareDetailPage() {
  const { id } = useParams<{ id: string }>();
  const query = useGet<Detail>(`/welfare/${id}`);
  const officers = useGet<{ id: string; name: string }[]>(
    '/welfare/officers',
    Boolean(query.data?.data.canAssign),
  );
  const action = useAction();
  const setStatus = (status: string) =>
    action.mutate({ method: 'POST', path: `/welfare/${id}/status`, body: { status } });

  return (
    <Loaded query={query}>
      {(r) => (
        <Page title={`${words(r.type)} request`} back={['/dashboard/welfare', 'Welfare']}>
          <Split
            aside={
              <>
                <Panel title="Progress">
                  <div className="grid gap-3">
                    <p className="flex items-center justify-between gap-3 text-sm">
                      Status
                      <Status value={r.status} />
                    </p>
                    {r.canAssign && (
                      <p className="flex justify-between gap-3 text-sm">
                        Officer
                        <span className="font-medium">
                          {officers.data?.data.find((o) => o.id === r.officerId)?.name ??
                            'None yet'}
                        </span>
                      </p>
                    )}
                    <div className="grid gap-2">
                      {r.canAssign && !['CLOSED', 'REJECTED'].includes(r.status) && (
                        <FormButton
                          label="Assign officer"
                          specs={[
                            {
                              name: 'userId',
                              label: 'Officer',
                              type: 'select',
                              required: true,
                              options: officers.data?.data.map((o) => [o.id, o.name]),
                            },
                          ]}
                          values={{ userId: r.officerId }}
                          request={(body) => ({
                            method: 'POST',
                            path: `/welfare/${id}/assign`,
                            body,
                          })}
                        />
                      )}
                      {r.next.map((s) =>
                        s === 'REJECTED' ? (
                          <Confirm
                            key={s}
                            label="Reject"
                            question="The person is told there is an update. This cannot be undone."
                            onConfirm={() => setStatus(s)}
                          />
                        ) : (
                          <Button key={s} disabled={action.isPending} onClick={() => setStatus(s)}>
                            {LABELS[s]}
                          </Button>
                        ),
                      )}
                      {r.canWithdraw && (
                        <Confirm
                          label="Withdraw request"
                          question="The request will be closed."
                          onConfirm={() =>
                            action.mutate({ method: 'POST', path: `/welfare/${id}/withdraw` })
                          }
                        />
                      )}
                    </div>
                  </div>
                </Panel>
                <History items={r.history} />
              </>
            }
          >
            <Panel title="The request">
              <p className="text-sm text-muted">
                {r.contactName}, {r.contactPhone || 'no phone'}, {day(r.createdAt)}
              </p>
              <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line">{r.details}</p>
            </Panel>
            <Panel
              title="Supporting documents"
              description="PDF or photo, up to 5 MB. Only this case team can open them."
            >
              <Documents
                purpose="WELFARE_DOCUMENT"
                ownerId={id}
                canAdd={!['CLOSED', 'REJECTED'].includes(r.status)}
              />
            </Panel>
            {r.canNote && (
              <Panel
                title="Internal notes"
                description="The person who asked cannot see these."
                action={
                  <FormButton
                    label="Add note"
                    variant="secondary"
                    specs={[{ name: 'note', label: 'Note', type: 'textarea', required: true }]}
                    request={(body) => ({ method: 'POST', path: `/welfare/${id}/notes`, body })}
                  />
                }
              >
                {r.notes.length === 0 ? (
                  <p className="text-muted">No notes yet.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {r.notes.map((n) => (
                      <li key={n.id} className="py-3">
                        <p className="whitespace-pre-line">{n.body}</p>
                        <p className="text-sm text-muted">
                          {n.by}, {day(n.at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            )}
          </Split>
        </Page>
      )}
    </Loaded>
  );
}
