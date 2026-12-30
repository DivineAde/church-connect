'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Button } from '@churchconnect/ui';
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
  Status,
  Tabs,
  useAction,
  useGet,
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
      description="Programmes, registrations and check-in."
      actions={
        manage && (
          <FormButton
            label="Add event"
            specs={specs}
            request={(body) => ({ method: 'POST', path: '/events', body })}
          />
        )
      }
    >
      <Tabs
        label="Which events"
        value={when}
        onChange={setWhen}
        items={[
          ['upcoming', 'Upcoming'],
          ['past', 'Past'],
        ]}
      />
      <Loaded
        query={events}
        empty={when === 'upcoming' ? 'No upcoming events.' : 'No past events.'}
      >
        {(list) => (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {list.map((e) => (
              <article
                key={e.id}
                data-reveal
                className="grid min-w-0 content-start gap-4 border border-line bg-bg p-5 rounded-card"
              >
                <div className="flex items-start gap-4">
                  <p className="grid size-16 shrink-0 place-content-center bg-chart text-center text-white rounded-tile">
                    <span className="text-2xl leading-none font-bold">
                      {new Date(e.startsAt).getDate()}
                    </span>
                    <span className="text-xs">
                      {new Date(e.startsAt).toLocaleDateString('en-NG', { month: 'short' })}
                    </span>
                  </p>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold break-words">{e.title}</h2>
                    <p className="text-sm text-muted">
                      {formatDateTime(e.startsAt)}, {e.location}
                    </p>
                  </div>
                  <Status value={e.status} />
                </div>
                {e.imageId && !manage && (
                  <Picture id={e.imageId} alt="" className="h-48 w-full rounded-tile" />
                )}
                {manage && (
                  <ImageField
                    purpose="EVENT_IMAGE"
                    ownerId={e.id}
                    alt=""
                    canEdit
                    className="h-28 w-48"
                  />
                )}
                <p className="whitespace-pre-line">{e.description}</p>
                <div className="grid gap-1.5">
                  <p className="text-sm font-medium">
                    {e.registeredCount} registered{e.capacity ? ` of ${e.capacity} places` : ''}
                  </p>
                  {e.capacity && (
                    <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                      <div
                        className="h-full rounded-full bg-chart"
                        style={{
                          width: `${Math.min(100, (e.registeredCount / e.capacity) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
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
              </article>
            ))}
          </div>
        )}
      </Loaded>
      {attendees && <Attendees id={attendees} onClose={() => setAttendees('')} />}
    </Page>
  );
}
