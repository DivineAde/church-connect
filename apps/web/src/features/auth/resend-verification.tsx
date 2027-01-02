'use client';

import { ApiError } from '@churchconnect/api-client';
import { Alert, Button } from '@churchconnect/ui';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, resetCsrf } from '@/lib/api';

// Matches the server, which ignores a second request for the same account within this time.
const SECONDS = 60;

/** Sends the confirmation email again, once the countdown has run out. */
export function ResendVerification({ email, wait = true }: { email: string; wait?: boolean }) {
  const [until, setUntil] = useState(() => (wait ? Date.now() + SECONDS * 1000 : 0));
  const [now, setNow] = useState(() => Date.now());
  // Worked out from the clock, so a background tab does not fall behind.
  const left = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (!left) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [left]);

  const restart = () => {
    setNow(Date.now());
    setUntil(Date.now() + SECONDS * 1000);
  };

  const resend = useMutation({
    mutationFn: () =>
      api.request('/auth/resend-verification', {
        method: 'POST',
        body: { email },
        skipRefresh: true,
      }),
    onSuccess: restart,
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      if (error.status === 403) resetCsrf();
      if (error.status === 429) restart();
    },
  });

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="secondary"
        disabled={left > 0 || resend.isPending}
        onClick={() => resend.mutate()}
      >
        {resend.isPending
          ? 'Sending'
          : left
            ? `Resend email in ${left}s`
            : 'Resend verification email'}
      </Button>
      {resend.isSuccess && (
        <p role="status" className="text-sm text-muted">
          {resend.data.message} Check your spam folder too.
        </p>
      )}
      {resend.isError && (
        <Alert>
          {resend.error instanceof ApiError && resend.error.status === 429
            ? 'Too many attempts. Wait a minute and try again.'
            : 'We could not send it. Check your connection and try again.'}
        </Alert>
      )}
    </div>
  );
}
