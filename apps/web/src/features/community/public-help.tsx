'use client';

import Link from 'next/link';
import { useState } from 'react';
import { RecordForm, useGet } from '@/features/admin/kit';
import { api } from '@/lib/api';
import { welfareSpecs } from './specs';

export function PublicHelp() {
  const church = useGet<{ name: string }>('/visitors/church');
  const [done, setDone] = useState('');
  return (
    <div className="min-h-dvh bg-surface px-5 py-10">
      <main
        id="main"
        className="mx-auto grid max-w-md gap-5 rounded-2xl border border-line bg-bg p-6 sm:p-8"
      >
        <h1 className="text-3xl font-bold">
          Ask {church.data?.data.name ?? 'our church'} for help
        </h1>
        {done ? (
          <p role="status">{done}</p>
        ) : (
          <>
            <p className="text-muted">
              For members and neighbours. A welfare officer will check the details with you. We
              cannot promise that every request will be met.
            </p>
            <p className="rounded-lg bg-surface p-3">
              In an emergency where life is at risk, call 112 first.
            </p>
            <RecordForm
              action="Send request"
              specs={[
                ...welfareSpecs,
                {
                  name: 'consent',
                  label: 'The church may contact me about this request',
                  type: 'checkbox',
                },
              ]}
              submit={async (body) =>
                setDone((await api.request('/welfare/public', { method: 'POST', body })).message)
              }
            />
          </>
        )}
        <p className="text-sm text-muted">
          Have an account?{' '}
          <Link href="/dashboard/welfare" className="text-brand underline">
            Sign in to follow your request
          </Link>
          .{' '}
          <Link href="/privacy" className="text-brand underline">
            Privacy notice
          </Link>
        </p>
      </main>
    </div>
  );
}
