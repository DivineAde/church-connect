'use client';

import { Alert } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  Confirm,
  day,
  Facts,
  FormButton,
  Loaded,
  options,
  Page,
  Panel,
  Split,
  Status,
  useAction,
  useGet,
  words,
} from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';

interface Detail {
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  status: string;
  firstVisit: string;
  service: string | null;
  consent: boolean;
  assignedToId: string | null;
  nextFollowUpAt: string | null;
  possibleDuplicates: number;
  followUps: { id: string; method: string; note: string; createdAt: string }[];
}

export default function VisitorPage() {
  const { id } = useParams<{ id: string }>();
  const { data: me } = useMe();
  const manage = Boolean(me?.permissions.includes('visitors.manage'));
  const query = useGet<Detail>(`/visitors/${id}`);
  const officers = useGet<{ id: string; name: string }[]>('/visitors/officers', manage);
  const action = useAction();

  return (
    <Loaded query={query}>
      {(v) => (
        <Page
          title={`${v.firstName} ${v.lastName}`}
          back={['/dashboard/visitors', 'Visitors']}
          actions={
            v.status !== 'CONVERTED' && (
              <>
                <FormButton
                  label="Add follow-up"
                  specs={[
                    {
                      name: 'method',
                      label: 'How',
                      type: 'select',
                      options: options('CALL', 'VISIT', 'MESSAGE', 'EMAIL', 'NOTE'),
                      required: true,
                    },
                    { name: 'note', label: 'What happened', type: 'textarea', required: true },
                    {
                      name: 'status',
                      label: 'Status now',
                      type: 'select',
                      options: options(
                        'CONTACT_PENDING',
                        'CONTACTED',
                        'FOLLOW_UP_SCHEDULED',
                        'INTERESTED',
                        'CLOSED',
                      ),
                      required: true,
                    },
                    { name: 'nextFollowUpAt', label: 'Next follow-up', type: 'datetime-local' },
                  ]}
                  request={(body) => ({ method: 'POST', path: `/visitors/${id}/follow-ups`, body })}
                />
                {manage && (
                  <>
                    <FormButton
                      label="Assign officer"
                      variant="secondary"
                      specs={[
                        {
                          name: 'userId',
                          label: 'Officer',
                          type: 'select',
                          required: true,
                          options: officers.data?.data.map((o) => [o.id, o.name]),
                        },
                      ]}
                      values={{ userId: v.assignedToId }}
                      request={(body) => ({ method: 'POST', path: `/visitors/${id}/assign`, body })}
                    />
                    <Confirm
                      label="Add to members"
                      question="This creates a pending member record from the visitor's details."
                      onConfirm={() =>
                        action.mutate({ method: 'POST', path: `/visitors/${id}/convert` })
                      }
                    />
                  </>
                )}
              </>
            )
          }
        >
          {v.possibleDuplicates > 0 && (
            <Alert>Another visitor record has the same phone or email.</Alert>
          )}
          {!v.consent && <Alert>This visitor has not agreed to be contacted.</Alert>}
          <Split
            aside={
              <Panel title="Follow-up">
                <dl className="grid gap-3 text-sm">
                  <div>
                    <dt className="text-muted">Status</dt>
                    <dd className="mt-1">
                      <Status value={v.status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Officer</dt>
                    <dd className="font-medium">
                      {officers.data?.data.find((o) => o.id === v.assignedToId)?.name ??
                        (v.assignedToId ? 'Assigned' : 'None yet')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Next follow-up</dt>
                    <dd className="font-medium">
                      {v.nextFollowUpAt ? day(v.nextFollowUpAt) : 'Not set'}
                    </dd>
                  </div>
                </dl>
              </Panel>
            }
          >
            <Facts
              items={[
                ['Phone', v.phone],
                ['Email', v.email],
                ['First visit', day(v.firstVisit)],
                ['Service', v.service],
              ]}
            />
            <Panel title="Contact history">
              {v.followUps.length ? (
                <ol className="grid">
                  {v.followUps.map((f) => (
                    <li
                      key={f.id}
                      className="relative border-l border-line-strong pb-4 pl-5 last:border-transparent last:pb-0"
                    >
                      <span
                        className="absolute top-1.5 -left-1 size-2 bg-ink rounded-full"
                        aria-hidden
                      />
                      <p className="font-medium">
                        {words(f.method)}{' '}
                        <span className="text-sm font-normal text-muted">{day(f.createdAt)}</span>
                      </p>
                      <p className="whitespace-pre-line">{f.note}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-muted">No contact recorded yet.</p>
              )}
            </Panel>
          </Split>
        </Page>
      )}
    </Loaded>
  );
}
