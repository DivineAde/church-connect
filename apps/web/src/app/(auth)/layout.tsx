import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SplitFrame } from '@/components/split-frame';

export const metadata: Metadata = { referrer: 'no-referrer' };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <SplitFrame
      title="The people who serve, and the people who come, in one place."
      text="Sign in to see your church’s notices, register for events and follow your requests."
      points={[
        'Your password is stored only as a hash',
        'Each role sees only its own work',
        'End any signed-in device from your account',
      ]}
    >
      {children}
    </SplitFrame>
  );
}
