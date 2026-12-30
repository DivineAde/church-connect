'use client';

import { Badge } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  Confirm,
  day,
  Facts,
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
import { ImageField } from '@/features/files/files';
import { useMe } from '@/features/auth/use-me';
import { memberSpecs } from '../specs';

interface Detail {
  id: string;
  number: string;
  firstName: string;
  lastName: string;
  status: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  joinedAt: string | null;
  history: { id: string; toStatus: string; createdAt: string }[];
  departments: { department: { id: string; name: string }; isLeader: boolean }[];
  attendance: { id: string; session: { title: string; startsAt: string } }[];
}

export default function MemberPage() {
  const { id } = useParams<{ id: string }>();
  const { data: me } = useMe();
  const query = useGet<Detail>(`/members/${id}`);
  const action = useAction();
  const can = (p: string) => me?.permissions.includes(p);

  return (
    <Loaded query={query}>
      {(m) => (
        <Page
          title={`${m.firstName} ${m.lastName}`}
          back={['/dashboard/members', 'Members']}
          actions={
            <>
              {can('members.update') && (
                <FormButton
                  label="Edit"
                  title="Edit member"
                  specs={memberSpecs}
                  values={{ ...m }}
                  request={(body) => ({
                    method: 'PATCH',
                    path: `/members/${id}`,
                    body: { ...body, status: body.status ?? m.status },
                  })}
                />
              )}
              {can('members.delete') && m.status !== 'ARCHIVED' && (
                <Confirm
                  label="Archive"
                  question="The record and its history are kept, but hidden from the member list."
                  onConfirm={() => action.mutate({ method: 'DELETE', path: `/members/${id}` })}
                />
              )}
            </>
          }
        >
          <Split
            aside={
              <>
                <Panel title="Profile">
                  <div className="grid justify-items-start gap-4">
                    <ImageField
                      purpose="MEMBER_PHOTO"
                      ownerId={id}
                      alt={`${m.firstName} ${m.lastName}`}
                      canEdit={Boolean(can('members.update'))}
                      className="size-40"
                    />
                    <p className="font-bold">{m.number}</p>
                    <Status value={m.status} />
                  </div>
                </Panel>
                <Panel title="Membership history">
                  <ol className="grid">
                    {m.history.map((h) => (
                      <li
                        key={h.id}
                        className="relative border-l border-line-strong pb-4 pl-5 last:border-transparent last:pb-0"
                      >
                        <span
                          className="absolute top-1.5 -left-1 size-2 bg-ink rounded-full"
                          aria-hidden
                        />
                        <p className="font-medium">{words(h.toStatus)}</p>
                        <p className="text-sm text-muted">{day(h.createdAt)}</p>
                      </li>
                    ))}
                  </ol>
                </Panel>
              </>
            }
          >
            <Facts
              items={[
                ['Phone', m.phone],
                ['Email', m.email],
                ['Gender', m.gender && words(m.gender)],
                ['Date of birth', m.dateOfBirth && day(m.dateOfBirth)],
                ['Joined', m.joinedAt && day(m.joinedAt)],
                ['Address', m.address],
              ]}
            />
            <Panel title="Departments">
              {m.departments.length ? (
                <ul className="divide-y divide-line">
                  {m.departments.map((d) => (
                    <li key={d.department.id} className="flex justify-between gap-3 py-3">
                      <span className="font-medium">{d.department.name}</span>
                      <Badge tone={d.isLeader ? 'ok' : 'plain'}>
                        {d.isLeader ? 'Leader' : 'Member'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">Not in a department.</p>
              )}
            </Panel>
            <Panel title="Recent attendance">
              {m.attendance.length ? (
                <ul className="divide-y divide-line">
                  {m.attendance.map((a) => (
                    <li key={a.id} className="flex justify-between gap-3 py-3">
                      <span className="font-medium">{a.session.title}</span>
                      <span className="text-muted">{day(a.session.startsAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">No attendance recorded.</p>
              )}
            </Panel>
          </Split>
        </Page>
      )}
    </Loaded>
  );
}
