'use client';

import { Alert, Card } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  Confirm,
  day,
  FormButton,
  Loaded,
  options,
  Page,
  Row,
  Rows,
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
          <Card className="grid gap-1">
            <p className="font-semibold">{words(v.status)}</p>
            <p>{[v.phone, v.email].filter(Boolean).join(', ') || 'No contact details'}</p>
            <p className="text-muted">
              First visit {day(v.firstVisit)}
              {v.service && `, ${v.service}`}
            </p>
            <p className="text-muted">
              Officer:{' '}
              {officers.data?.data.find((o) => o.id === v.assignedToId)?.name ??
                (v.assignedToId ? 'Assigned' : 'None yet')}
            </p>
            {v.nextFollowUpAt && (
              <p className="text-muted">Next follow-up {day(v.nextFollowUpAt)}</p>
            )}
          </Card>
          <h2 className="text-xl font-bold">Contact history</h2>
          {v.followUps.length ? (
            <Rows>
              {v.followUps.map((f) => (
                <Row key={f.id}>
                  <div>
                    <p className="font-medium">{words(f.method)}</p>
                    <p className="whitespace-pre-line">{f.note}</p>
                  </div>
                  <span className="text-muted">{day(f.createdAt)}</span>
                </Row>
              ))}
            </Rows>
          ) : (
            <p className="text-muted">No contact recorded yet.</p>
          )}
        </Page>
      )}
    </Loaded>
  );
}
