import { buttonClass } from '@churchconnect/ui';
import { ArrowUp, Menu } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { HeaderAccount } from './account-links';
import { FooterWordmark } from './footer-wordmark';
import { JoinLink } from './account-links';
import { HeaderShell } from './header-shell';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { ThemeToggle } from './theme-toggle';
import { ScrollFx } from './scroll-fx';

const LINKS = [
  ['/about', 'About'],
  ['/modules', 'Modules'],
  ['/roles', 'Roles'],
  ['/security', 'Security'],
  ['/questions', 'Questions'],
] as const;

const foot = 'inline-flex min-h-11 items-center text-white/85 hover:text-white hover:underline';

/** Header and footer of the ChurchConnect product pages. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site-theme">
      <ScrollFx />
      <HeaderShell>
        <div className="wide flex items-center justify-between gap-4 py-3">
          <Link
            href="/"
            aria-label="ChurchConnect home"
            className="inline-flex min-h-11 items-center"
          >
            <Logo />
          </Link>
          <nav
            aria-label="Main"
            className="flex max-lg:hidden rounded-btn p-1"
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
            <ThemeToggle />
            <HeaderAccount />
            <MobileMenu icon={<Menu className="size-5" />} links={[...LINKS]} withAccount />
          </div>
        </div>
      </HeaderShell>
      {children}
      <footer className="on-ink pt-1">
        <div className="relative overflow-hidden bg-[#0a0b0e] text-white">
          <div className="wide relative flex flex-wrap items-center justify-between gap-6 border-b border-white/15 py-12">
            <p className="max-w-xl text-3xl leading-tight font-medium tracking-tight sm:text-5xl">
              Keep every member and guest in view.
            </p>
            <JoinLink className={buttonClass('light')} />
          </div>
          <div className="wide relative grid gap-10 py-10 sm:py-12 grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div className="col-span-2 grid content-start gap-4 md:col-span-1">
              <Logo className="text-3xl" size={44} />
              <p className="max-w-xs text-white/75">
                Church management software for parishes, built in Lagos.
              </p>
            </div>
            {[
              ['Product', LINKS],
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
          <FooterWordmark />
          <div className="wide relative flex flex-wrap items-center justify-between gap-3 border-t border-white/15 py-4">
            <p className="text-sm text-white/70">© {new Date().getFullYear()} ChurchConnect</p>
            <a href="#" className={`${foot} gap-2 text-sm`}>
              Back to top <ArrowUp className="size-4" aria-hidden />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
