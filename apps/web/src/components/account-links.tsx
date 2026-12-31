'use client';

import { buttonClass } from '@churchconnect/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useMe } from '@/features/auth/use-me';

/** A call to join for visitors, and the way back to the dashboard for someone signed in. */
export function JoinLink({ className, children }: { className: string; children?: ReactNode }) {
  const signedIn = Boolean(useMe().data);
  return (
    <Link href={signedIn ? '/dashboard' : '/register'} className={className}>
      {signedIn ? 'Open dashboard' : (children ?? 'Create an account')}
    </Link>
  );
}

/** The buttons at the top right of the product pages. */
export function HeaderAccount() {
  const me = useMe();
  // Sign in shows straight away and gives way to the dashboard once a session is confirmed.
  if (me.data) {
    return (
      <Link href="/dashboard" className={buttonClass('primary', 'max-sm:hidden')}>
        Open dashboard
      </Link>
    );
  }
  return (
    <>
      <Link href="/login" className={buttonClass('ghost', 'max-sm:hidden')}>
        Sign in
      </Link>
      <Link href="/register" className={buttonClass('primary', 'max-sm:hidden')}>
        Create an account
      </Link>
    </>
  );
}

export function MemberButton() {
  const signedIn = Boolean(useMe().data);
  return (
    <Link href={signedIn ? '/dashboard' : '/login'} className={buttonClass('primary', 'shrink-0')}>
      {signedIn ? 'Open dashboard' : 'Member sign in'}
    </Link>
  );
}
