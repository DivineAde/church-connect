'use client';

import { formatDateTime } from '@churchconnect/shared';
import Link from 'next/link';
import { useState } from 'react';
import {
  FormButton,
  Loaded,
  options,
  Page,
  Pager,
  Row,
  Rows,
  useGet,
  words,
} from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';

interface Session {
  id: string;
  title: string;
  kind: string;
  startsAt: string;
  department: string | null;
  present: number;
}

export default function AttendancePage() {
  const { data: me } = useMe();
  const [page, setPage] = useState(1);
  const sessions = useGet<Session[]>(`/attendance/sessions?page=${page}`);
  const departments = useGet<{ id: string; name: string; canManage: boolean }[]>('/departments');
  const anywhere = me?.permissions.includes('attendance.create');
  const leads = departments.data?.data.filter((d) => d.canManage) ?? [];

  return (
    <Page
      title="Attendance"
      actions={
        (anywhere || leads.length > 0) && (
          <FormButton
            label="Open a session"
            specs={[
              { name: 'title', label: 'Title', required: true },
              {
                name: 'kind',
                label: 'Type',
                type: 'select',
                options: options('SUNDAY', 'MIDWEEK', 'SPECIAL', 'DEPARTMENT'),
                required: true,
              },
              { name: 'startsAt', label: 'Starts', type: 'datetime-local', required: true },
              {
                name: 'departmentId',
                label: anywhere ? 'Department (leave empty for the whole church)' : 'Department',
                type: 'select',
                required: !anywhere,
                options: leads.map((d) => [d.id, d.name]),
              },
            ]}
            request={(body) => ({ method: 'POST', path: '/attendance/sessions', body })}
          />
        )
      }
    >
      <Loaded query={sessions} empty="Open a session to start recording attendance.">
        {(list) => (
          <Rows>
            {list.map((s) => (
              <Row key={s.id}>
                <div>
                  <Link
                    href={`/dashboard/attendance/${s.id}`}
                    className="font-semibold text-brand underline"
                  >
                    {s.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {formatDateTime(s.startsAt)}, {s.department ?? words(s.kind)}
                  </p>
                </div>
                <span className="font-semibold">{s.present} present</span>
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
      <Pager page={page} pages={sessions.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
