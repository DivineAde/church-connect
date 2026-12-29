'use client';

import type { SessionInfo } from '@churchconnect/types';
import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button, Card, Skeleton } from '@churchconnect/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MyProfile } from '@/features/admin/my-profile';
import { AuthForm } from '@/features/auth/auth-form';
import { schemas } from '@/features/auth/schemas';
import { authKeys, useMe } from '@/features/auth/use-me';
import { api } from '@/lib/api';

export default function AccountPage() {
  const { data: me } = useMe();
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
    <div className="grid grid-cols-1 gap-6">
      <h1 className="text-3xl font-bold">Account</h1>
      <Card>
        <p className="font-semibold">{me?.name}</p>
        <p className="break-all text-muted">{me?.email}</p>
      </Card>
      <MyProfile />
      <Card className="grid grid-cols-1 gap-4">
        <h2 className="text-xl font-bold">Where you are signed in</h2>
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
          {sessions.data?.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.userAgent ?? 'Unknown device'}</p>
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
      </Card>
      <Card className="grid grid-cols-1 gap-4">
        <h2 className="text-xl font-bold">Change password</h2>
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
      </Card>
    </div>
  );
}
