import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SplitFrame } from '@/components/split-frame';

export const metadata: Metadata = { referrer: 'no-referrer' };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <SplitFrame
      title="Your church, in one place."
    >
      {children}
    </SplitFrame>
  );
}
