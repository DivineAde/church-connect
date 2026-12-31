'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useRef } from 'react';
import { useMe } from '@/features/auth/use-me';
import { Logo } from './logo';

export function MobileMenu({
  icon,
  links,
  withAccount,
}: {
  icon: ReactNode;
  links: (readonly [string, string])[];
  /** Ends the list with sign-in links, or the dashboard for someone signed in. */
  withAccount?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const signedIn = Boolean(useMe().data);
  const account = signedIn
    ? ([['/dashboard', 'Open dashboard']] as const)
    : ([
        ['/login', 'Sign in'],
        ['/register', 'Create an account'],
      ] as const);
  const button = 'grid size-11 cursor-pointer place-items-center';
  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        className={`${button} lg:hidden`}
        onClick={() => ref.current?.showModal()}
      >
        {icon}
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-bg p-4 text-ink"
      >
        <div className="flex items-center justify-between">
          <Logo />
          <button
            type="button"
            aria-label="Close menu"
            className={button}
            onClick={() => ref.current?.close()}
          >
            <X className="size-6" aria-hidden />
          </button>
        </div>
        <nav aria-label="Menu" className="mt-6 grid">
          {[...links, ...(withAccount ? account : [])].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={() => ref.current?.close()}
              className="flex min-h-14 items-center border-b border-line text-2xl font-medium"
            >
              {label}
            </Link>
          ))}
        </nav>
      </dialog>
    </>
  );
}
