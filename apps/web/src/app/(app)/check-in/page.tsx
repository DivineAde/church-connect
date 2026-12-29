'use client';

import { Button, Card } from '@churchconnect/ui';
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
      <Card className="grid justify-items-start gap-4">
        {action.isSuccess ? (
          <p role="status" className="text-lg font-semibold">
            {action.data.message}
          </p>
        ) : code ? (
          <>
            <p>Confirm that you are here.</p>
            {action.isError && (
              <p role="alert" className="text-danger">
                {action.error.message}
              </p>
            )}
            <Button
              disabled={action.isPending}
              onClick={() =>
                action.mutate({ method: 'POST', path: '/attendance/check-in', body: { code } })
              }
            >
              {action.isPending ? 'Checking in' : 'Check me in'}
            </Button>
          </>
        ) : (
          <p>Scan the QR code shown at the venue with your phone camera.</p>
        )}
      </Card>
    </Page>
  );
}
