'use client';

import { Button, cn } from '@churchconnect/ui';
import { Check, QrCode } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Page, useAction } from '@/features/admin/kit';

export default function CheckInPage() {
  const code = useSyncExternalStore(
    () => () => undefined,
    () => new URLSearchParams(window.location.hash.slice(1)).get('code') ?? '',
    () => '',
  );
  const action = useAction();
  return (
    <Page title="Check in">
      <div className="grid justify-items-center gap-5 border border-line bg-bg px-5 py-12 text-center rounded-card">
        <span
          className={cn(
            'grid size-24 place-items-center rounded-card text-white',
            action.isSuccess ? 'bg-ok' : 'grad-dusk',
          )}
          aria-hidden
        >
          {action.isSuccess ? <Check className="size-12" /> : <QrCode className="size-12" />}
        </span>
        {action.isSuccess ? (
          <p role="status" className="text-2xl font-bold">
            {action.data.message}
          </p>
        ) : code ? (
          <>
            <p className="text-lg">Confirm that you are here.</p>
            {action.isError && (
              <p role="alert" className="text-danger">
                {action.error.message}
              </p>
            )}
            <Button
              className="w-full max-w-xs"
              disabled={action.isPending}
              onClick={() =>
                action.mutate({ method: 'POST', path: '/attendance/check-in', body: { code } })
              }
            >
              {action.isPending ? 'Checking in' : 'Check me in'}
            </Button>
          </>
        ) : (
          <p className="max-w-xs text-muted">
            Scan the QR code shown at the venue with your phone camera.
          </p>
        )}
      </div>
    </Page>
  );
}
