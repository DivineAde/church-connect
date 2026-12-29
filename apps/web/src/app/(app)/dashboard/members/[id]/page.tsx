'use client';

import { Card } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import {
  Confirm,
  day,
  FormButton,
  Loaded,
  Page,
  Row,
  Rows,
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
          <ImageField
            purpose="MEMBER_PHOTO"
            ownerId={id}
            alt={`${m.firstName} ${m.lastName}`}
            canEdit={Boolean(can('members.update'))}
          />
          <Card>
            <dl className="grid gap-4 sm:grid-cols-2">
              {[
                ['Member number', m.number],
                ['Status', words(m.status)],
                ['Phone', m.phone],
                ['Email', m.email],
                ['Gender', m.gender && words(m.gender)],
                ['Date of birth', m.dateOfBirth && day(m.dateOfBirth)],
                ['Joined', m.joinedAt && day(m.joinedAt)],
                ['Address', m.address],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-muted">{k}</dt>
                  <dd className="font-medium break-words">{v || 'Not recorded'}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <h2 className="text-xl font-bold">Departments</h2>
          {m.departments.length ? (
            <Rows>
              {m.departments.map((d) => (
                <Row key={d.department.id}>
                  <span>{d.department.name}</span>
                  <span className="text-muted">{d.isLeader ? 'Leader' : 'Member'}</span>
                </Row>
              ))}
            </Rows>
          ) : (
            <p className="text-muted">Not in a department.</p>
          )}
          <h2 className="text-xl font-bold">Recent attendance</h2>
          {m.attendance.length ? (
            <Rows>
              {m.attendance.map((a) => (
                <Row key={a.id}>
                  <span>{a.session.title}</span>
                  <span className="text-muted">{day(a.session.startsAt)}</span>
                </Row>
              ))}
            </Rows>
          ) : (
            <p className="text-muted">No attendance recorded.</p>
          )}
          <h2 className="text-xl font-bold">Membership history</h2>
          <Rows>
            {m.history.map((h) => (
              <Row key={h.id}>
                <span>{words(h.toStatus)}</span>
                <span className="text-muted">{day(h.createdAt)}</span>
              </Row>
            ))}
          </Rows>
        </Page>
      )}
    </Loaded>
  );
}
