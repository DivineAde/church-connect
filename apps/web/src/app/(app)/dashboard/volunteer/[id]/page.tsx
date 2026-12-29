'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Alert, Badge, Button } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  FormButton,
  Loaded,
  Page,
  Row,
  Rows,
  useAction,
  useGet,
  words,
} from '@/features/admin/kit';

interface Roster {
  title: string;
  startsAt: string;
  cancelled: boolean;
  shifts: { id: string; name: string; phone: string | null; status: string; hours: number }[];
  available: { userId: string; name: string }[];
}

export default function RosterPage() {
  const { id } = useParams<{ id: string }>();
  const query = useGet<Roster>(`/volunteers/opportunities/${id}/shifts`);
  const action = useAction();
  const mark = (shift: string, attended: boolean) =>
    action.mutate({
      method: 'POST',
      path: `/volunteers/shifts/${shift}/attendance`,
      body: { attended },
    });

  return (
    <Loaded query={query}>
      {(r) => {
        const started = new Date(r.startsAt) <= new Date();
        return (
          <Page
            title={r.title}
            actions={
              !r.cancelled && (
                <FormButton
                  label="Add a volunteer"
                  specs={[
                    {
                      name: 'userId',
                      label: 'Approved volunteer',
                      type: 'select',
                      required: true,
                      options: r.available.map((a) => [a.userId, a.name]),
                    },
                  ]}
                  request={(body) => ({
                    method: 'POST',
                    path: `/volunteers/opportunities/${id}/shifts`,
                    body,
                  })}
                />
              )
            }
          >
            <p className="text-muted">
              {formatDateTime(r.startsAt)}
              {!started && '. Attendance opens when the shift starts.'}
            </p>
            {r.cancelled && <Alert>This shift was cancelled.</Alert>}
            {r.shifts.length === 0 ? (
              <p className="text-muted">No one has signed up.</p>
            ) : (
              <Rows>
                {r.shifts.map((s) => (
                  <Row key={s.id}>
                    <div>
                      <p className="font-semibold">
                        {s.name}{' '}
                        <Badge tone={s.status === 'ATTENDED' ? 'ok' : 'plain'}>
                          {s.status === 'ATTENDED' ? `Attended, ${s.hours} hours` : words(s.status)}
                        </Badge>
                      </p>
                      <p className="text-sm text-muted">{s.phone}</p>
                    </div>
                    {started && !r.cancelled && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          disabled={action.isPending}
                          onClick={() => mark(s.id, true)}
                        >
                          Attended
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={action.isPending}
                          onClick={() => mark(s.id, false)}
                        >
                          Absent
                        </Button>
                        <FormButton
                          label="Set hours"
                          variant="secondary"
                          specs={[
                            {
                              name: 'hours',
                              label: 'Hours served',
                              type: 'number',
                              required: true,
                            },
                          ]}
                          values={{ hours: s.hours || '' }}
                          request={(body) => ({
                            method: 'POST',
                            path: `/volunteers/shifts/${s.id}/attendance`,
                            body: { ...body, attended: true },
                          })}
                        />
                      </div>
                    )}
                  </Row>
                ))}
              </Rows>
            )}
          </Page>
        );
      }}
    </Loaded>
  );
}
