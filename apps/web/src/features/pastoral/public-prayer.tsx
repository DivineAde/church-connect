'use client';

import Link from 'next/link';
import { useState } from 'react';
import { RecordForm, useGet } from '@/features/admin/kit';
import { api } from '@/lib/api';
import { prayerSpecs } from './specs';

export function PublicPrayer() {
  const church = useGet<{ name: string }>('/visitors/church');
  const [done, setDone] = useState('');
  return (
    <div className="min-h-dvh bg-surface px-5 py-10">
      <main
        id="main"
        className="mx-auto grid max-w-md gap-5 rounded-2xl border border-line bg-bg p-6 sm:p-8"
      >
        <h1 className="text-3xl font-bold">
          Ask {church.data?.data.name ?? 'our church'} to pray with you
        </h1>
        {done ? (
          <p role="status">{done}</p>
        ) : (
          <>
            <p className="text-muted">
              Pastoral leaders read every request. Your name and contact are optional. Please leave
              out anything you do not want the church to know.
            </p>
            <RecordForm
              action="Send request"
              specs={[
                ...prayerSpecs,
                { name: 'contactName', label: 'Your name (optional)' },
                { name: 'contactDetail', label: 'Phone or email (optional)' },
              ]}
              submit={async (body) =>
                setDone(
                  (await api.request('/prayer-requests/public', { method: 'POST', body })).message,
                )
              }
            />
          </>
        )}
        <p className="text-sm text-muted">
          Have an account?{' '}
          <Link href="/dashboard/prayer" className="text-brand underline">
            Sign in to follow your request
          </Link>{' '}
          or to ask for counselling.{' '}
          <Link href="/privacy" className="text-brand underline">
            Privacy notice
          </Link>
        </p>
      </main>
    </div>
  );
}
