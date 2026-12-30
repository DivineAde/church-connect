'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge } from '@churchconnect/ui';
import Link from 'next/link';
import { useState } from 'react';
import {
  FormButton,
  Loaded,
  options,
  Page,
  Pager,
  rowLink,
  Table,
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
      description="Open a session, then let members scan or mark them yourself."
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
          <Table
            caption="Attendance sessions"
            columns={['Session', 'When', 'For', 'Present']}
            rows={list.map((s) => ({
              key: s.id,
              cells: [
                <Link key="t" href={`/dashboard/attendance/${s.id}`} className={rowLink}>
                  {s.title}
                </Link>,
                formatDateTime(s.startsAt),
                <Badge key="k">{s.department ?? words(s.kind)}</Badge>,
                <span key="p" className="text-lg font-bold tabular-nums">
                  {s.present}
                </span>,
              ],
            }))}
          />
        )}
      </Loaded>
      <Pager page={page} pages={sessions.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
