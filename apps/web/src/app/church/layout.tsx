import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { buttonClass } from '@churchconnect/ui';
import { Mark } from '@/components/logo';
import { ScrollFx } from '@/components/scroll-fx';
import { env } from '@/config/env';
import { churchSite, publicFile } from '@/features/church/data';
import { available, SECTIONS } from '@/features/church/sections';

export async function generateMetadata(): Promise<Metadata> {
  const site = await churchSite();
  const name = site?.church.name ?? 'Our church';
  const description =
    site?.church.welcome ?? `Service times, events and ways to get in touch with ${name}.`;
  return {
    title: { default: name, template: `%s | ${name}` },
    description,
    openGraph: { title: name, description, type: 'website', siteName: name },
  };
}

const link =
  'inline-flex min-h-11 shrink-0 items-center px-4 text-sm font-medium hover:bg-surface rounded-btn';
const foot = 'inline-flex min-h-11 items-center text-white/85 hover:text-white hover:underline';

export default async function ChurchLayout({ children }: { children: ReactNode }) {
  const site = await churchSite();
  if (!site) {
    return (
      <main id="main" className="grid min-h-dvh place-content-center gap-3 p-6 text-center">
        <h1 className="text-3xl font-medium">The church website cannot load just now</h1>
        <p className="text-muted">Please try again in a minute.</p>
      </main>
    );
  }
  const { church } = site;
  // The server only accepts colours that keep white text readable.
  const theme = church.accent
    ? ({ '--brand': church.accent, '--brand-strong': church.accent } as CSSProperties)
    : undefined;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Church',
    name: church.name,
    url: `${env.appUrl}/church`,
    ...(church.address && { address: church.address }),
    ...(church.phone && { telephone: church.phone }),
    ...(church.email && { email: church.email }),
  };
  return (
    <div style={theme}>
      <script
        type="application/ld+json"
        // Escaping "<" stops church text from closing the script element.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replaceAll('<', '\\u003c') }}
      />
      <ScrollFx />
      <header className="sticky top-0 z-40 bg-page/95 backdrop-blur">
        <div className="mx-auto max-w-[84rem] px-3 py-2 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <Link href="/church" className="flex min-h-11 min-w-0 items-center gap-3">
              {church.logoId ? (
                <img src={publicFile(church.logoId)} alt="" className="size-10 object-contain" />
              ) : (
                <Mark className="shrink-0 text-ink" />
              )}
              <span className="text-lg font-bold tracking-tight sm:text-xl">{church.name}</span>
            </Link>
            <Link href="/login" className={buttonClass('primary', 'shrink-0')}>
              Member sign in
            </Link>
          </div>
          <nav
            aria-label="Church"
            className="mt-2 flex overflow-x-auto bg-bg shadow-soft rounded-btn p-1"
          >
            {available(site).map((s) => (
              <Link key={s} href={`/church/${s}`} className={link}>
                {SECTIONS[s]}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="on-ink px-2 pt-4 pb-2 sm:px-4 sm:pb-4">
        <div className="mx-auto max-w-[84rem] bg-[#0a0b0e] p-6 text-white sm:p-12">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-3xl font-medium">{church.name}</p>
              {church.address && <p className="mt-2 text-white/75">{church.address}</p>}
            </div>
            <div className="flex flex-wrap gap-x-6">
              {[
                ['/visit', 'First visit'],
                ['/pray', 'Prayer'],
                ['/help', 'Get help'],
                ['/privacy', 'Privacy'],
                ['/terms', 'Terms'],
              ].map(([href, label]) => (
                <Link key={href} href={href!} className={foot}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <p className="mt-8 border-t border-white/15 pt-4 text-sm text-white/70">
            Website by ChurchConnect
          </p>
        </div>
      </footer>
    </div>
  );
}
