'use client';

import { Button, buttonClass } from '@churchconnect/ui';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Upload } from 'lucide-react';
import Link from 'next/link';
import { type ChangeEvent, useDeferredValue, useState } from 'react';
import { toast } from 'sonner';
import {
  Avatar,
  FormButton,
  Loaded,
  Page,
  Pager,
  rowLink,
  SearchInput,
  Select,
  Status,
  Table,
  useGet,
  words,
} from '@/features/admin/kit';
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
      description="Everyone in the parish, with their number and status."
      actions={
        <>
          {can('members.update') && (
            <Button variant="secondary" onClick={() => void download()}>
              <Download className="size-4" aria-hidden />
              Export CSV
            </Button>
          )}
          {can('members.create') && (
            <>
              <label className={buttonClass('secondary', 'has-focus-visible:outline-3')}>
                <Upload className="size-4" aria-hidden />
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
        <div role="status" className="border border-warn/25 bg-warn-soft p-4 rounded-control">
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
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <SearchInput
            label="Search name, phone, email or number"
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
          />
        </div>
        <Select
          label="Status"
          className="min-w-48 max-sm:flex-1"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <option value="">All except archived</option>
          {['PENDING', 'ACTIVE', 'INACTIVE', 'TRANSFERRED', 'ARCHIVED'].map((s) => (
            <option key={s} value={s}>
              {words(s)}
            </option>
          ))}
        </Select>
      </div>
      <Loaded query={members} empty="No members match. Add one, or import a CSV file.">
        {(list) => (
          <Table
            caption="Members"
            columns={['Name', 'Number', 'Phone', 'Email', 'Status']}
            rows={list.map((m) => ({
              key: m.id,
              cells: [
                <Link key="n" href={`/dashboard/members/${m.id}`} className={rowLink}>
                  <Avatar name={`${m.firstName} ${m.lastName}`} className="size-9" />
                  {m.firstName} {m.lastName}
                </Link>,
                m.number,
                m.phone,
                m.email,
                <Status key="s" value={m.status} />,
              ],
            }))}
          />
        )}
      </Loaded>
      <Pager page={page} pages={members.data?.meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
