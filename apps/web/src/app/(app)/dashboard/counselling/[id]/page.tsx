'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Button, Card } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import { Confirm, FormButton, Loaded, Page, useAction, useGet, words } from '@/features/admin/kit';
import { type Appointment, statusLabel } from '@/features/pastoral/appointments';
import { History, timeSpecs } from '@/features/pastoral/specs';

type Detail = Appointment & {
  reason: string;
  mine: boolean;
  isCounsellor: boolean;
  canAssign: boolean;
  history: { id: string; action: string; at: string; by: string | null }[];
};

export default function AppointmentPage() {
  const { id } = useParams<{ id: string }>();
  const query = useGet<Detail>(`/counselling/${id}`);
  const counsellors = useGet<{ id: string; name: string }[]>(
    '/counselling/counsellors',
    Boolean(query.data?.data.canAssign),
  );
  const action = useAction();
  const post = (verb: string) =>
    action.mutate({ method: 'POST', path: `/counselling/${id}/${verb}` });

  return (
    <Loaded query={query}>
      {(a) => {
        const open = ['PENDING', 'APPROVED', 'SCHEDULED'].includes(a.status);
        return (
          <Page title={`${words(a.category)} counselling`}>
            <Card className="grid gap-2">
              <p className="text-lg font-semibold">{statusLabel(a)}</p>
              {a.scheduledAt && (
                <p>
                  {a.status === 'APPROVED' ? 'Suggested time: ' : 'Appointment: '}
                  {formatDateTime(a.scheduledAt)}
                </p>
              )}
              {a.venue && <p className="break-words">Where: {a.venue}</p>}
              <p className="text-muted">
                Asked for {formatDateTime(a.preferredAt)}
                {a.alternativeAt && ` or ${formatDateTime(a.alternativeAt)}`},{' '}
                {words(a.mode).toLowerCase()}
              </p>
              <p className="text-muted">
                {!a.mine && `From ${a.requester}. `}
                {a.counsellor ? `Counsellor: ${a.counsellor}` : 'No counsellor assigned yet.'}
              </p>
              <p className="mt-2 max-w-prose whitespace-pre-line">{a.reason}</p>
            </Card>
            {open && (
              <div className="flex flex-wrap gap-2">
                {a.canAssign && (
                  <FormButton
                    label="Assign counsellor"
                    specs={[
                      {
                        name: 'userId',
                        label: 'Counsellor',
                        type: 'select',
                        required: true,
                        options: counsellors.data?.data.map((u) => [u.id, u.name]),
                      },
                    ]}
                    values={{ userId: a.counsellorId }}
                    request={(body) => ({
                      method: 'POST',
                      path: `/counselling/${id}/assign`,
                      body,
                    })}
                  />
                )}
                {a.isCounsellor && (
                  <FormButton
                    label={a.scheduledAt ? 'Change time' : 'Set time'}
                    title="Set the appointment"
                    specs={[
                      {
                        name: 'startsAt',
                        label: 'Date and time',
                        type: 'datetime-local',
                        required: true,
                      },
                      { name: 'venue', label: 'Room or meeting link' },
                    ]}
                    values={{ startsAt: a.scheduledAt ?? a.preferredAt, venue: a.venue }}
                    request={(body) => ({
                      method: 'POST',
                      path: `/counselling/${id}/schedule`,
                      body,
                    })}
                  />
                )}
                {a.mine && a.status === 'APPROVED' && (
                  <Button disabled={action.isPending} onClick={() => post('accept')}>
                    Accept this time
                  </Button>
                )}
                {a.mine && (
                  <FormButton
                    label="Ask for another time"
                    variant="secondary"
                    specs={timeSpecs}
                    request={(body) => ({
                      method: 'POST',
                      path: `/counselling/${id}/reschedule`,
                      body,
                    })}
                  />
                )}
                {a.isCounsellor && a.status === 'SCHEDULED' && (
                  <Button
                    variant="secondary"
                    disabled={action.isPending}
                    onClick={() => post('complete')}
                  >
                    Mark as completed
                  </Button>
                )}
                {(a.isCounsellor || a.canAssign) && a.status !== 'SCHEDULED' && (
                  <Confirm
                    label="Decline"
                    question="The person is told there is an update. This cannot be undone."
                    onConfirm={() => post('decline')}
                  />
                )}
                {(a.mine || a.isCounsellor) && (
                  <Confirm
                    label="Cancel appointment"
                    question="This cannot be undone."
                    onConfirm={() => post('cancel')}
                  />
                )}
              </div>
            )}
            <History items={a.history} />
          </Page>
        );
      }}
    </Loaded>
  );
}
