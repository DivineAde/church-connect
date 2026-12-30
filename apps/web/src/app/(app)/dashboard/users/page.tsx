'use client';

import { formatDateTime, ROLES } from '@churchconnect/shared';
import type { UserSummary } from '@churchconnect/types';
import { Alert, Badge, Button, Field, Skeleton } from '@churchconnect/ui';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDeferredValue, useState } from 'react';
import { toast } from 'sonner';
import {
  Avatar,
  Confirm,
  Loaded,
  Modal,
  Page,
  Pager,
  Row,
  Rows,
  SearchInput,
  Table,
  useGet,
} from '@/features/admin/kit';
import { actionName } from '@/features/admin/action-name';
import { useMe } from '@/features/auth/use-me';
import { roleName } from '@/features/users/role-name';
import { api } from '@/lib/api';

const keys = {
  all: ['users'] as const,
  list: (page: number, search: string) => ['users', 'list', page, search] as const,
};

interface Activity {
  id: string;
  action: string;
  at: string;
}

function ActivityList({ user, onClose }: { user: UserSummary; onClose: () => void }) {
  const list = useGet<Activity[]>(`/users/${user.id}/activity`);
  return (
    <Modal title={`Activity: ${user.name}`} onClose={onClose}>
      <Loaded query={list} empty="Nothing recorded yet.">
        {(rows) => (
          <Rows>
            {rows.map((r) => (
              <Row key={r.id}>
                <span>{actionName(r.action)}</span>
                <span className="text-sm text-muted">{formatDateTime(r.at)}</span>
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

function Invite() {
  const [open, setOpen] = useState(false);
  const [roles, setRoles] = useState<string[]>(['MEMBER']);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const client = useQueryClient();
  const send = useMutation({
    mutationFn: () => api.request('/users', { method: 'POST', body: { name, email, roles } }),
    onSuccess: async (r) => {
      toast.success(r.message);
      setOpen(false);
      setName('');
      setEmail('');
      await client.invalidateQueries({ queryKey: keys.all });
    },
  });
  return (
    <>
      <Button onClick={() => setOpen(true)}>Invite someone</Button>
      {open && (
        <Modal title="Invite someone" onClose={() => setOpen(false)}>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              send.mutate();
            }}
          >
            {send.isError && <Alert>{send.error.message}</Alert>}
            <Field label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <Field
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <RoleBoxes roles={roles} onChange={setRoles} legend="Roles" />
            <Button type="submit" disabled={send.isPending || roles.length === 0}>
              {send.isPending ? 'Sending' : 'Send invitation'}
            </Button>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Close
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}

function RoleBoxes({
  roles,
  onChange,
  legend,
}: {
  roles: string[];
  onChange: (roles: string[]) => void;
  legend: string;
}) {
  return (
    <fieldset className="grid gap-1 sm:grid-cols-2">
      <legend className="sr-only">{legend}</legend>
      {ROLES.map((role) => (
        <label key={role} className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={roles.includes(role)}
            onChange={(e) =>
              onChange(e.target.checked ? [...roles, role] : roles.filter((r) => r !== role))
            }
          />
          {roleName(role)}
        </label>
      ))}
    </fieldset>
  );
}

function RoleEditor({ user, onClose }: { user: UserSummary; onClose: () => void }) {
  const [roles, setRoles] = useState<string[]>(user.roles);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: () => api.request(`/users/${user.id}/roles`, { method: 'PUT', body: { roles } }),
    onSuccess: async (r) => {
      toast.success(r.message);
      await client.invalidateQueries({ queryKey: keys.all });
      onClose();
    },
  });

  return (
    <Modal title={`Roles for ${user.name}`} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        {save.isError && <Alert>{save.error.message}</Alert>}
        <RoleBoxes roles={roles} onChange={setRoles} legend={`Roles for ${user.name}`} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending || roles.length === 0}>
            {save.isPending ? 'Saving' : 'Save roles'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function UsersPage() {
  const { data: me } = useMe();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<UserSummary | null>(null);
  const [viewing, setViewing] = useState<UserSummary | null>(null);
  const client = useQueryClient();
  const action = useMutation({
    mutationFn: (call: { method: 'POST'; path: string; body?: unknown }) =>
      api.request(call.path, { method: call.method, body: call.body }),
    onSuccess: (r) => toast.success(r.message),
    onError: (e) => toast.error(e.message, { id: 'user' }),
    onSettled: () => client.invalidateQueries({ queryKey: keys.all }),
  });
  const term = useDeferredValue(search.trim());
  const allowed = Boolean(me?.permissions.includes('users.manage'));

  const users = useQuery({
    queryKey: keys.list(page, term),
    enabled: allowed,
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      api.request<UserSummary[]>(
        `/users?${new URLSearchParams({ page: String(page), limit: '20', search: term })}`,
        { signal },
      ),
  });

  if (!allowed) return <Alert>You do not have permission to manage users.</Alert>;
  const meta = users.data?.meta;

  return (
    <Page title="Users" description="Accounts, roles and signed-in devices." actions={<Invite />}>
      <SearchInput
        label="Search by name or email"
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
      />
      {users.isPending && (
        <div className="grid gap-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-14" />
          ))}
        </div>
      )}
      {users.isError && (
        <div className="grid justify-items-start gap-3">
          <Alert>{users.error.message}</Alert>
          <Button onClick={() => void users.refetch()}>Try again</Button>
        </div>
      )}
      {users.data?.data.length === 0 && (
        <p className="border border-dashed border-line-strong p-6 text-muted rounded-card">
          No users match that search.
        </p>
      )}
      {(users.data?.data.length ?? 0) > 0 && (
        <Table
          caption="Users"
          columns={['User', 'Roles', 'Actions']}
          rows={users.data!.data.map((u) => ({
            key: u.id,
            cells: [
              <span key="n" className="flex items-center gap-3">
                <Avatar name={u.name} className="size-9" />
                <span className="min-w-0">
                  <span className="block font-bold">{u.name}</span>
                  <span className="break-all text-muted">{u.email}</span>
                </span>
              </span>,
              <span key="r" className="flex flex-wrap gap-1">
                {u.roles.map((r) => (
                  <Badge key={r}>{roleName(r)}</Badge>
                ))}
                {!u.verified && <Badge tone="warn">Email not verified</Badge>}
                {!u.active && <Badge tone="danger">Deactivated</Badge>}
              </span>,
              <div key="a" className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setViewing(u)}>
                  Activity
                </Button>
                {u.id !== me?.id && (
                  <>
                    <Button variant="secondary" onClick={() => setEditing(u)}>
                      Edit roles
                    </Button>
                    <Confirm
                      label="Sign out devices"
                      question={`${u.name} will need to sign in again everywhere.`}
                      onConfirm={() =>
                        action.mutate({ method: 'POST', path: `/users/${u.id}/revoke-sessions` })
                      }
                    />
                    <Confirm
                      label={!u.active ? 'Activate' : 'Deactivate'}
                      question={
                        !u.active
                          ? `${u.name} will be able to sign in again.`
                          : `${u.name} is signed out and cannot sign in until activated.`
                      }
                      onConfirm={() =>
                        action.mutate({
                          method: 'POST',
                          path: `/users/${u.id}/active`,
                          body: { active: !u.active },
                        })
                      }
                    />
                  </>
                )}
              </div>,
            ],
          }))}
        />
      )}
      {editing && <RoleEditor user={editing} onClose={() => setEditing(null)} />}
      {viewing && <ActivityList user={viewing} onClose={() => setViewing(null)} />}
      <Pager page={page} pages={meta?.totalPages} onPage={setPage} />
    </Page>
  );
}
