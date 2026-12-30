'use client';

import type { SessionInfo } from '@churchconnect/types';
import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, Skeleton } from '@churchconnect/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Avatar, Page, Panel, Split } from '@/features/admin/kit';
import { MyProfile } from '@/features/admin/my-profile';
import { AuthForm } from '@/features/auth/auth-form';
import { schemas } from '@/features/auth/schemas';
import { authKeys, useMe } from '@/features/auth/use-me';
import { roleName } from '@/features/users/role-name';
import { api } from '@/lib/api';

/** "Chrome on Windows" from a browser's long description of itself. */
function device(agent: string | null) {
  if (!agent) return 'Unknown device';
  const find = (list: [RegExp, string][]) => list.find(([test]) => test.test(agent))?.[1];
  const browser = find([
    [/Edg\//, 'Edge'],
    [/OPR\//, 'Opera'],
    [/Firefox\//, 'Firefox'],
    [/Chrome\/|CriOS\//, 'Chrome'],
    [/Safari\//, 'Safari'],
  ]);
  const system = find([
    [/iPhone/, 'iPhone'],
    [/iPad/, 'iPad'],
    [/Android/, 'Android'],
    [/Windows/, 'Windows'],
    [/Mac OS X/, 'Mac'],
    [/Linux/, 'Linux'],
  ]);
  return browser && system ? `${browser} on ${system}` : (browser ?? agent);
}

export default function AccountPage() {
  const { data: me } = useMe();
  const [all, setAll] = useState(false);
  const client = useQueryClient();
  const sessions = useQuery({
    queryKey: authKeys.sessions,
    queryFn: async ({ signal }) =>
      (await api.request<SessionInfo[]>('/auth/sessions', { signal })).data,
  });
  const end = useMutation({
    mutationFn: (id: string) => api.request(`/auth/sessions/${id}`, { method: 'DELETE' }),
    onSuccess: (r) => toast.success(r.message),
    onError: (e) => toast.error(e.message, { id: 'session' }),
    onSettled: () => client.invalidateQueries({ queryKey: authKeys.sessions }),
  });

  const endOthers = useMutation({
    mutationFn: () => api.request('/auth/sessions/revoke-others', { method: 'POST' }),
    onSuccess: (r) => toast.success(r.message),
    onError: (e) => toast.error(e.message, { id: 'session' }),
    onSettled: () => client.invalidateQueries({ queryKey: authKeys.sessions }),
  });

  return (
    <Page title="Account" description="Your profile, your password and where you are signed in.">
      <Split
        aside={
          <>
            <div className="overflow-hidden rounded-card border border-line bg-bg">
              <div className="grad-dusk h-24" aria-hidden />
              <div className="px-5 pb-5">
                <Avatar
                  name={me?.name ?? ''}
                  className="-mt-8 size-16 border-4 border-bg text-lg"
                />
                <p className="mt-3 text-xl font-bold">{me?.name}</p>
                <p className="break-all text-muted">{me?.email}</p>
                <p className="mt-3 flex flex-wrap gap-1">
                  {me?.roles.map((r) => (
                    <Badge key={r}>{roleName(r)}</Badge>
                  ))}
                </p>
              </div>
            </div>
            <Panel title="Change password">
              <AuthForm
                schema={schemas.change}
                fields={[
                  {
                    name: 'currentPassword',
                    label: 'Current password',
                    type: 'password',
                    autoComplete: 'current-password',
                  },
                  {
                    name: 'newPassword',
                    label: 'New password',
                    type: 'password',
                    autoComplete: 'new-password',
                    hint: 'At least 12 characters.',
                  },
                ]}
                action="Change password"
                pending="Changing password"
                submit={async (v) =>
                  (await api.request('/auth/change-password', { method: 'POST', body: v })).message
                }
                onDone={(message) => {
                  toast.success(message);
                  void client.invalidateQueries({ queryKey: authKeys.sessions });
                }}
              />
            </Panel>
          </>
        }
      >
        <MyProfile />
        <Panel title="Where you are signed in">
          <div className="grid grid-cols-1 gap-4">
            {sessions.isPending && <Skeleton className="h-20 w-full" />}
            {sessions.isError && (
              <p role="alert" className="text-danger">
                Sessions could not be loaded.{' '}
                <button
                  type="button"
                  className="min-h-11 underline"
                  onClick={() => void sessions.refetch()}
                >
                  Try again
                </button>
              </p>
            )}
            <ul className="divide-y divide-line">
              {sessions.data?.slice(0, all ? undefined : 5).map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{device(s.userAgent)}</p>
                    <p className="text-sm text-muted">Last active {formatDateTime(s.lastUsedAt)}</p>
                  </div>
                  {s.current ? (
                    <Badge tone="ok">This device</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      disabled={end.isPending}
                      onClick={() => end.mutate(s.id)}
                    >
                      End session
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {(sessions.data?.length ?? 0) > 5 && (
              <Button variant="ghost" className="justify-self-start" onClick={() => setAll(!all)}>
                {all ? 'Show fewer' : `Show all ${sessions.data?.length} sessions`}
              </Button>
            )}
            {(sessions.data?.length ?? 0) > 1 && (
              <Button
                variant="secondary"
                className="justify-self-start"
                disabled={endOthers.isPending}
                onClick={() => endOthers.mutate()}
              >
                {endOthers.isPending ? 'Signing out' : 'Sign out everywhere else'}
              </Button>
            )}
          </div>
        </Panel>
      </Split>
    </Page>
  );
}
