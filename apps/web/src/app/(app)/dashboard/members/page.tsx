'use client';

import { Badge, Button, buttonClass, Field } from '@churchconnect/ui';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { type ChangeEvent, useDeferredValue, useState } from 'react';
import { toast } from 'sonner';
import { FormButton, Loaded, Page, Pager, Row, Rows, useGet, words } from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { api } from '@/lib/api';
import { memberSpecs } from './specs';

interface Member {
  id: string;
  number: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  status: string;
}

export default function MembersPage() {
  const { data: me } = useMe();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [skipped, setSkipped] = useState<{ row: number; reason: string }[]>([]);
  const client = useQueryClient();
  const term = useDeferredValue(search.trim());
  const params = new URLSearchParams({
    page: String(page),
    search: term,
    ...(status && { status }),
  });
  const members = useGet<Member[]>(`/members?${params}`);
  const can = (p: string) => me?.permissions.includes(p);

  async function download() {
    try {
      const { data } = await api.request<{ csv: string }>('/members/export');
      const url = URL.createObjectURL(new Blob(['\uFEFF', data.csv], { type: 'text/csv' }));
      Object.assign(document.createElement('a'), { href: url, download: 'members.csv' }).click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error((e as Error).message, { id: 'export' });
    }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const result = await api.request<{ skipped: { row: number; reason: string }[] }>(
        '/members/import',
        { method: 'POST', body: { csv: await file.text() } },
      );
      toast.success(result.message);
      setSkipped(result.data.skipped);
      await client.invalidateQueries({ queryKey: ['api'] });
    } catch (e) {
      toast.error((e as Error).message, { id: 'import' });
    }
  }

  return (
    <Page
      title="Members"
      actions={
        <>
          {can('members.update') && (
            <Button variant="secondary" onClick={() => void download()}>
              Export CSV
            </Button>
          )}
          {can('members.create') && (
            <>
              <label className={buttonClass('secondary', 'has-focus-visible:outline-3')}>
                Import CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) => void upload(e)}
                />
              </label>
              <FormButton
                label="Add member"
                specs={memberSpecs}
                values={{ status: 'ACTIVE' }}
                request={(body) => ({
                  method: 'POST',
                  path: '/members',
                  body: { ...body, status: body.status ?? 'ACTIVE' },
                })}
              />
            </>
          )}
        </>
      }
    >
      {skipped.length > 0 && (
        <div role="status" className="rounded-lg bg-surface p-4">
          <p className="font-semibold">{skipped.length} rows were not imported</p>
          <ul className="max-h-40 overflow-auto text-sm">
            {skipped.map((s) => (
              <li key={s.row}>
                Row {s.row}: {s.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <Field
          label="Search name, phone, email or number"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <label className="grid gap-1.5">
          <span className="font-medium">Status</span>
          <select
            className="min-h-11 rounded-lg border border-line-strong bg-bg px-3"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All except archived</option>
            {['PENDING', 'ACTIVE', 'INACTIVE', 'TRANSFERRED', 'ARCHIVED'].map((s) => (
              <option key={s} value={s}>
                {words(s)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Loaded query={members} empty="No members match. Add one, or import a CSV file.">
        {(list) => (
          <Rows>
            {list.map((m) => (
              <Row key={m.id}>
                <div>
                  <Link
                    href={`/dashboard/members/${m.id}`}
                    className="font-semibold text-brand underline"
                  >
                    {m.firstName} {m.lastName}
                  </Link>
                  <p className="text-sm text-muted">
                    {[m.number, m.phone, m.email].filter(Boolean).join(', ')}
                  </p>
                </div>
                <Badge tone={m.status === 'ACTIVE' ? 'ok' : 'plain'}>{words(m.status)}</Badge>
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
      <Pager page={page} pages={members.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
