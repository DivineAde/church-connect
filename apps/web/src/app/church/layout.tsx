import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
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

const link = 'inline-flex min-h-11 shrink-0 items-center underline-offset-4 hover:underline';

export default async function ChurchLayout({ children }: { children: ReactNode }) {
  const site = await churchSite();
  if (!site) {
    return (
      <main id="main" className="grid min-h-dvh place-content-center gap-3 p-6 text-center">
        <h1 className="text-2xl font-bold">The church website cannot load just now</h1>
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
      <header className="border-b border-line bg-bg">
        <div className="mx-auto max-w-6xl px-5 py-3">
          <div className="flex items-center justify-between gap-4">
            <Link href="/church" className="flex min-h-11 items-center gap-3">
              {church.logoId && (
                <img src={publicFile(church.logoId)} alt="" className="size-10 object-contain" />
              )}
              <span className="font-display text-xl font-bold">{church.name}</span>
            </Link>
            <Link href="/login" className={link}>
              Member sign in
            </Link>
          </div>
          <nav aria-label="Church" className="-mx-1 flex gap-5 overflow-x-auto px-1 font-medium">
            {available(site).map((s) => (
              <Link key={s} href={`/church/${s}`} className={link}>
                {SECTIONS[s]}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-muted">
          <p>
            {church.name}
            {church.address ? `, ${church.address}` : ''}
          </p>
          <div className="flex gap-5">
            <Link href="/privacy" className={link}>
              Privacy
            </Link>
            <Link href="/terms" className={link}>
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
