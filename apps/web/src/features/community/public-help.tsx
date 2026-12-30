'use client';

import Link from 'next/link';
import { useState } from 'react';
import { RecordForm, useGet } from '@/features/admin/kit';
import { SplitFrame } from '@/components/split-frame';
import { api } from '@/lib/api';
import { welfareSpecs } from './specs';

export function PublicHelp() {
  const church = useGet<{ name: string }>('/visitors/church');
  const [done, setDone] = useState('');
  return (
    <SplitFrame
      title="Tell us what you need, in private."
      text="A welfare officer checks the details with you and follows the request through."
      points={[
        'Seen only by the welfare team',
        'A welfare officer reviews each request',
        'Food, medical, school and more',
      ]}
    >
      <div className="grid gap-5">
        <h1 className="text-4xl font-medium">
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
            <p className="border border-warn/25 bg-warn-soft p-3 text-warn rounded-control">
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
      </div>
    </SplitFrame>
  );
}
