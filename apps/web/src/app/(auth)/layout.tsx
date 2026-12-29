import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';

export const metadata: Metadata = { referrer: 'no-referrer' };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface px-5 py-10">
      <div className="mx-auto grid max-w-md gap-6">
        <header className="justify-self-center">
          <Link href="/">
            <Logo />
          </Link>
        </header>
        <main id="main" className="rounded-2xl border border-line bg-bg p-6 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
