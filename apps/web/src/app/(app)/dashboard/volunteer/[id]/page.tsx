'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Alert, Button } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  Avatar,
  FormButton,
  Loaded,
  Page,
  Status,
  Table,
  useAction,
  useGet,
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
            back={['/dashboard/volunteer', 'Volunteering']}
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
              <Table
                caption="Volunteers on this shift"
                columns={['Volunteer', 'Phone', 'Attendance', 'Actions']}
                rows={r.shifts.map((s) => ({
                  key: s.id,
                  cells: [
                    <span key="n" className="flex items-center gap-3 font-bold">
                      <Avatar name={s.name} className="size-9" />
                      {s.name}
                    </span>,
                    s.phone,
                    <Status
                      key="s"
                      value={s.status}
                      label={s.status === 'ATTENDED' ? `Attended, ${s.hours} hours` : undefined}
                    />,
                    started && !r.cancelled ? (
                      <div key="a" className="flex flex-wrap gap-2">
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
                    ) : null,
                  ],
                }))}
              />
            )}
          </Page>
        );
      }}
    </Loaded>
  );
}
