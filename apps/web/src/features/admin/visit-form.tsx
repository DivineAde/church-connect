'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SplitFrame } from '@/components/split-frame';
import { api } from '@/lib/api';
import { RecordForm, useGet } from './kit';

/** The church's own welcome card, separate from the ChurchConnect product page. */
export function VisitForm() {
  const church = useGet<{ name: string }>('/visitors/church');
  const [done, setDone] = useState('');
  return (
    <SplitFrame
      title="We are glad you came."
      text="Leave your details and someone will be in touch. It is your choice whether we may contact you."
      points={[
        'No account needed',
        'Only the church follow-up team sees this',
        'You choose whether we contact you',
      ]}
    >
      <div className="grid gap-5">
        <h1 className="text-4xl font-medium">
          Welcome to {church.data?.data.name ?? 'our church'}
        </h1>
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
      </div>
    </SplitFrame>
  );
}
