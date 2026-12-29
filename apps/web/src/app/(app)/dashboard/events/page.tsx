'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, Card } from '@churchconnect/ui';
import { useState } from 'react';
import {
  Confirm,
  FormButton,
  Loaded,
  Modal,
  options,
  Page,
  Row,
  Rows,
  type Spec,
  useAction,
  useGet,
  words,
} from '@/features/admin/kit';
import { ImageField, Picture } from '@/features/files/files';
import { useMe } from '@/features/auth/use-me';

interface Event {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  startsAt: string;
  endsAt: string;
  capacity: number | null;
  status: string;
  registeredCount: number;
  registered: boolean;
  imageId: string | null;
}

const specs: Spec[] = [
  { name: 'title', label: 'Title', required: true },
  {
    name: 'category',
    label: 'Category',
    type: 'select',
    required: true,
    options: options(
      'SERVICE',
      'CONFERENCE',
      'CRUSADE',
      'RETREAT',
      'SEMINAR',
      'YOUTH',
      'TRAINING',
      'OUTREACH',
    ),
  },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  { name: 'location', label: 'Location', required: true },
  { name: 'startsAt', label: 'Starts', type: 'datetime-local', required: true },
  { name: 'endsAt', label: 'Ends', type: 'datetime-local', required: true },
  { name: 'capacity', label: 'Places (leave empty for no limit)', type: 'number' },
];

function Attendees({ id, onClose }: { id: string; onClose: () => void }) {
  const list = useGet<{ id: string; name: string; email: string }[]>(`/events/${id}/registrations`);
  return (
    <Modal title="Registered" onClose={onClose}>
      <Loaded query={list} empty="No one has registered yet.">
        {(rows) => (
          <Rows>
            {rows.map((u) => (
              <Row key={u.id}>
                <span>{u.name}</span>
                <span className="text-sm text-muted">{u.email}</span>
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
      <Button className="mt-4" variant="secondary" onClick={onClose}>
        Close
      </Button>
    </Modal>
  );
}

export default function EventsPage() {
  const { data: me } = useMe();
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const [attendees, setAttendees] = useState('');
  const events = useGet<Event[]>(`/events?when=${when}`);
  const action = useAction();
  const manage = me?.permissions.includes('events.manage');
  const takeAttendance = me?.permissions.includes('attendance.create');
  const act = (method: 'POST' | 'DELETE', path: string, body?: unknown) =>
    action.mutate({ method, path, body });

  return (
    <Page
      title="Events"
      actions={
        <>
          <Button
            variant="secondary"
            onClick={() => setWhen(when === 'upcoming' ? 'past' : 'upcoming')}
          >
            {when === 'upcoming' ? 'Show past events' : 'Show upcoming'}
          </Button>
          {manage && (
            <FormButton
              label="Add event"
              specs={specs}
              request={(body) => ({ method: 'POST', path: '/events', body })}
            />
          )}
        </>
      }
    >
      <Loaded
        query={events}
        empty={when === 'upcoming' ? 'No upcoming events.' : 'No past events.'}
      >
        {(list) => (
          <div className="grid gap-4">
            {list.map((e) => (
              <Card key={e.id} className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">{e.title}</h2>
                  <Badge tone={e.status === 'PUBLISHED' ? 'ok' : 'plain'}>{words(e.status)}</Badge>
                </div>
                {e.imageId && !manage && <Picture id={e.imageId} alt="" className="h-48 w-full" />}
                {manage && (
                  <ImageField
                    purpose="EVENT_IMAGE"
                    ownerId={e.id}
                    alt=""
                    canEdit
                    className="h-28 w-48"
                  />
                )}
                <p className="text-muted">
                  {formatDateTime(e.startsAt)}, {e.location}
                </p>
                <p className="whitespace-pre-line">{e.description}</p>
                <p className="text-sm text-muted">
                  {e.registeredCount} registered{e.capacity ? ` of ${e.capacity} places` : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  {e.status === 'PUBLISHED' &&
                    when === 'upcoming' &&
                    (e.registered ? (
                      <Confirm
                        label="Cancel my place"
                        question="Give up your place at this event?"
                        onConfirm={() => act('DELETE', `/events/${e.id}/register`)}
                      />
                    ) : (
                      <Button
                        disabled={
                          action.isPending || Boolean(e.capacity && e.registeredCount >= e.capacity)
                        }
                        onClick={() => act('POST', `/events/${e.id}/register`)}
                      >
                        {e.capacity && e.registeredCount >= e.capacity ? 'Full' : 'Register'}
                      </Button>
                    ))}
                  {manage && (
                    <>
                      {e.status !== 'CANCELLED' && (
                        <FormButton
                          label="Edit"
                          title="Edit event"
                          variant="secondary"
                          specs={specs}
                          values={{ ...e }}
                          request={(body) => ({ method: 'PATCH', path: `/events/${e.id}`, body })}
                        />
                      )}
                      {e.status === 'DRAFT' && (
                        <Button onClick={() => act('POST', `/events/${e.id}/publish`)}>
                          Publish
                        </Button>
                      )}
                      {e.status === 'PUBLISHED' && (
                        <Button
                          variant="secondary"
                          onClick={() => act('POST', `/events/${e.id}/unpublish`)}
                        >
                          Unpublish
                        </Button>
                      )}
                      {e.status !== 'CANCELLED' && (
                        <Confirm
                          label="Cancel event"
                          question="Everyone registered is told by email. This cannot be undone."
                          onConfirm={() => act('POST', `/events/${e.id}/cancel`)}
                        />
                      )}
                      <Button variant="secondary" onClick={() => setAttendees(e.id)}>
                        Attendee list
                      </Button>
                      {takeAttendance && e.status === 'PUBLISHED' && (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            act('POST', '/attendance/sessions', {
                              title: e.title,
                              kind: 'EVENT',
                              startsAt: e.startsAt,
                              eventId: e.id,
                            })
                          }
                        >
                          Open check-in
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </Loaded>
      {attendees && <Attendees id={attendees} onClose={() => setAttendees('')} />}
    </Page>
  );
}
