import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClass } from '@churchconnect/ui';
import { Logo } from '@/components/logo';

const link = 'inline-flex min-h-11 items-center underline-offset-4 hover:underline';

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-bg">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/" aria-label="ChurchConnect home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-6 font-medium">
            <Link href="/#features" className={`${link} max-md:hidden`}>
              Features
            </Link>
            <Link href="/#access" className={`${link} max-md:hidden`}>
              Who sees what
            </Link>
            <Link href="/#security" className={`${link} max-md:hidden`}>
              Security
            </Link>
            <Link href="/login" className={link}>
              Sign in
            </Link>
            <Link href="/register" className={buttonClass('primary', 'max-sm:hidden')}>
              Create an account
            </Link>
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-muted">
          <Logo className="text-ink" />
          <p>Church management software, built in Lagos.</p>
          <Link href="/privacy" className={link}>
            Privacy notice
          </Link>
        </div>
      </footer>
    </>
  );
}
