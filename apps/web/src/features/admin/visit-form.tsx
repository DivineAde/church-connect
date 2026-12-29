'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { RecordForm, useGet } from './kit';

/** The church's own welcome card, separate from the ChurchConnect product page. */
export function VisitForm() {
  const church = useGet<{ name: string }>('/visitors/church');
  const [done, setDone] = useState('');
  return (
    <div className="min-h-dvh bg-surface px-5 py-10">
      <main
        id="main"
        className="mx-auto grid max-w-md gap-5 rounded-2xl border border-line bg-bg p-6 sm:p-8"
      >
        <h1 className="text-3xl font-bold">Welcome to {church.data?.data.name ?? 'our church'}</h1>
        {done ? (
          <p role="status">{done}</p>
        ) : (
          <>
            <p className="text-muted">
              First time here? Leave your details and we will be in touch.
            </p>
            <RecordForm
              action="Send my details"
              specs={[
                { name: 'firstName', label: 'First name', required: true },
                { name: 'lastName', label: 'Last name', required: true },
                { name: 'phone', label: 'Phone', type: 'tel' },
                { name: 'email', label: 'Email', type: 'email' },
                { name: 'service', label: 'Which service did you attend?' },
                {
                  name: 'consent',
                  label: 'The church may contact me about my visit',
                  type: 'checkbox',
                },
              ]}
              submit={async (body) =>
                setDone((await api.request('/visitors/register', { method: 'POST', body })).message)
              }
            />
          </>
        )}
        <p className="text-sm text-muted">
          Powered by ChurchConnect.{' '}
          <Link href="/privacy" className="text-brand underline">
            Privacy notice
          </Link>
        </p>
      </main>
    </div>
  );
}
