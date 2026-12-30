import { buttonClass } from '@churchconnect/ui';
import { ArrowUp, Menu } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { ScrollFx } from './scroll-fx';

const LINKS = [
  ['/#about', 'About'],
  ['/#modules', 'Modules'],
  ['/#roles', 'Roles'],
  ['/#security', 'Security'],
  ['/#questions', 'Questions'],
] as const;

const foot = 'inline-flex min-h-11 items-center text-white/85 hover:text-white hover:underline';

/** Header and footer of the ChurchConnect product pages. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <ScrollFx />
      <header className="sticky top-0 z-40 bg-page/90 backdrop-blur">
        <div className="mx-auto flex max-w-[84rem] items-center justify-between gap-4 px-3 py-3 sm:px-6">
          <Link
            href="/"
            aria-label="ChurchConnect home"
            className="inline-flex min-h-11 items-center"
          >
            <Logo />
          </Link>
          <nav
            aria-label="Main"
            className="flex bg-bg px-2 shadow-soft max-lg:hidden rounded-btn p-1"
          >
            {LINKS.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="inline-flex min-h-11 items-center px-4 text-sm font-medium hover:bg-surface rounded-btn"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonClass('ghost', 'max-sm:hidden')}>
              Sign in
            </Link>
            <Link href="/register" className={buttonClass('primary', 'max-sm:hidden')}>
              Create an account
            </Link>
            <MobileMenu
              icon={<Menu className="size-5" />}
              links={[...LINKS, ['/login', 'Sign in'], ['/register', 'Create an account']]}
            />
          </div>
        </div>
      </header>
      {children}
      <footer className="on-ink px-2 pt-4 pb-2 sm:px-4 sm:pb-4">
        <div className="relative mx-auto max-w-[84rem] overflow-hidden bg-[#0a0b0e] text-white">
          <div className="dots-light absolute inset-0 opacity-40" aria-hidden />
          <div className="relative grid gap-10 p-6 sm:p-12 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div className="grid content-start gap-4">
              <Logo className="text-3xl" size={44} />
              <p className="max-w-xs text-white/75">
                Church management software for parishes, built in Lagos.
              </p>
            </div>
            {[
              ['Product', LINKS.slice(0, 3)],
              [
                'For your church',
                [
                  ['/church', 'Parish website'],
                  ['/visit', 'First-time visitors'],
                  ['/pray', 'Prayer requests'],
                  ['/help', 'Ask for help'],
                ],
              ],
              [
                'Account',
                [
                  ['/login', 'Sign in'],
                  ['/register', 'Create an account'],
                  ['/privacy', 'Privacy notice'],
                  ['/terms', 'Terms of use'],
                ],
              ],
            ].map(([title, list]) => (
              <div key={title as string} className="grid content-start justify-items-start">
                <p className="mb-2 text-sm text-white/60">{title as string}</p>
                {(list as [string, string][]).map(([href, label]) => (
                  <Link key={href} href={href} className={foot}>
                    {label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className="relative mx-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 py-4 sm:mx-12">
            <p className="text-sm text-white/70">© {new Date().getFullYear()} ChurchConnect</p>
            <a href="#" className={`${foot} gap-2 text-sm`}>
              Back to top <ArrowUp className="size-4" aria-hidden />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
