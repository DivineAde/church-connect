import type { Metadata } from 'next';
import Link from 'next/link';
import { MemberButton } from '@/components/account-links';
import type { CSSProperties, ReactNode } from 'react';
import { Mark } from '@/components/logo';
import { ScrollFx } from '@/components/scroll-fx';
import { ChurchNav } from '@/features/church/nav';
import { env } from '@/config/env';
import { churchSite, publicFile } from '@/features/church/data';
import { available, primaryLink, SECTIONS } from '@/features/church/sections';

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

const foot = 'inline-flex min-h-11 items-center text-white/85 hover:text-white hover:underline';

const FOOTER = [
  [
    'Come and see',
    [
      ['/visit', 'First visit'],
      ['/pray', 'Prayer'],
      ['/help', 'Get help'],
    ],
  ],
  [
    'Members',
    [
      ['/dashboard', 'Member area'],
      ['/privacy', 'Privacy'],
      ['/terms', 'Terms'],
    ],
  ],
] as const;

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
        <div className="wide py-2">
          <div className="flex items-center justify-between gap-4">
            <Link href="/church" className="flex min-h-11 min-w-0 items-center gap-3">
              {church.logoId ? (
                <img src={publicFile(church.logoId)} alt="" className="size-10 object-contain" />
              ) : (
                <Mark className="shrink-0 text-ink" />
              )}
              <span className="text-lg font-bold tracking-tight sm:text-xl">{church.name}</span>
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <Link href="/visit" className={`${primaryLink} max-sm:hidden`}>
                Plan a visit
              </Link>
              <MemberButton />
            </div>
          </div>
          <ChurchNav
            items={available(site).map((s) => ({ href: `/church/${s}`, label: SECTIONS[s] }))}
          />
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="on-ink pt-1">
        <div className="wide bg-[#0a0b0e] py-10 text-white sm:py-12">
          <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
            <div className="grid content-start gap-2">
              <p className="text-3xl font-medium">{church.name}</p>
              {church.address && <p className="max-w-sm text-white/75">{church.address}</p>}
              {church.phone && (
                <a href={`tel:${church.phone}`} className={foot}>
                  {church.phone}
                </a>
              )}
              {church.email && (
                <a href={`mailto:${church.email}`} className={`${foot} break-all`}>
                  {church.email}
                </a>
              )}
            </div>
            {FOOTER.map(([title, links]) => (
              <nav key={title} aria-label={title} className="grid content-start">
                <p className="mb-1 text-sm text-white/60">{title}</p>
                {links.map(([href, label]) => (
                  <Link key={href} href={href} className={foot}>
                    {label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
          <p className="mt-8 border-t border-white/15 pt-4 text-sm text-white/70">
            Website by ChurchConnect
          </p>
        </div>
      </footer>
    </div>
  );
}
