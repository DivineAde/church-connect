'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge } from '@churchconnect/ui';
import {
  Confirm,
  FormButton,
  Loaded,
  Page,
  Row,
  Rows,
  type Spec,
  useAction,
  useGet,
} from '@/features/admin/kit';
import { Documents, DownloadLink } from '@/features/files/files';
import { useMe } from '@/features/auth/use-me';

interface Announcement {
  id: string;
  title: string;
  body: string;
  departmentId: string | null;
  department: string | null;
  publishAt: string | null;
  expiresAt: string | null;
  sendEmail: boolean;
  canManage: boolean;
  isPublic: boolean;
  files: { id: string; name: string }[];
}

export default function AnnouncementsPage() {
  const { data: me } = useMe();
  const list = useGet<Announcement[]>('/announcements');
  const departments = useGet<{ id: string; name: string; canManage: boolean }[]>('/departments');
  const action = useAction();
  const anywhere = me?.permissions.includes('announcements.manage');
  const led = departments.data?.data.filter((d) => d.canManage) ?? [];
  const specs: Spec[] = [
    { name: 'title', label: 'Title', required: true },
    { name: 'body', label: 'Message', type: 'textarea', required: true },
    {
      name: 'departmentId',
      label: anywhere ? 'Department (leave empty for the whole church)' : 'Department',
      type: 'select',
      required: !anywhere,
      options: led.map((d) => [d.id, d.name]),
    },
    { name: 'publishNow', label: 'Publish now', type: 'checkbox' },
    {
      name: 'publishAt',
      label: 'Or publish later (leave both empty to keep a draft)',
      type: 'datetime-local',
    },
    { name: 'expiresAt', label: 'Stop showing after', type: 'datetime-local' },
    ...(anywhere
      ? [
          {
            name: 'isPublic',
            label: 'Show on the public website (whole church notices only)',
            type: 'checkbox' as const,
          },
        ]
      : []),
    { name: 'sendEmail', label: 'Also email the people who can see it', type: 'checkbox' },
  ];
  const canPost = anywhere || led.length > 0;

  return (
    <Page
      title="Announcements"
      actions={
        canPost && (
          <FormButton
            label="New announcement"
            specs={specs}
            values={{ publishNow: true }}
            request={(body) => ({ method: 'POST', path: '/announcements', body })}
          />
        )
      }
    >
      <Loaded query={list} empty="Nothing has been announced yet.">
        {(rows) => (
          <Rows>
            {rows.map((a) => {
              const state = !a.publishAt
                ? 'Draft'
                : new Date(a.publishAt) > new Date()
                  ? 'Scheduled'
                  : a.expiresAt && new Date(a.expiresAt) < new Date()
                    ? 'Expired'
                    : 'Published';
              return (
                <Row key={a.id}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {a.title}{' '}
                      {a.canManage && (
                        <Badge tone={state === 'Published' ? 'ok' : 'plain'}>{state}</Badge>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {a.department ?? 'Whole church'}
                      {a.publishAt && `, ${formatDateTime(a.publishAt)}`}
                    </p>
                    <p className="mt-1 whitespace-pre-line">{a.body}</p>
                    {a.canManage ? (
                      <details className="mt-2">
                        <summary className="min-h-11 cursor-pointer py-2 font-medium">
                          Attachments ({a.files.length})
                        </summary>
                        <Documents purpose="ANNOUNCEMENT_ATTACHMENT" ownerId={a.id} canAdd />
                      </details>
                    ) : (
                      <p className="flex flex-wrap gap-x-4">
                        {a.files.map((f) => (
                          <DownloadLink key={f.id} file={f} />
                        ))}
                      </p>
                    )}
                  </div>
                  {a.canManage && canPost && (
                    <div className="flex gap-2">
                      <FormButton
                        label="Edit"
                        title="Edit announcement"
                        variant="secondary"
                        specs={specs}
                        values={{ ...a }}
                        request={(body) => ({
                          method: 'PATCH',
                          path: `/announcements/${a.id}`,
                          body,
                        })}
                      />
                      <Confirm
                        label="Delete"
                        question="This removes the announcement for everyone."
                        onConfirm={() =>
                          action.mutate({ method: 'DELETE', path: `/announcements/${a.id}` })
                        }
                      />
                    </div>
                  )}
                </Row>
              );
            })}
          </Rows>
        )}
      </Loaded>
    </Page>
  );
}
