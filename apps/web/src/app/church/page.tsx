import Link from 'next/link';
import { churchSite } from '@/features/church/data';
import { HeroArt } from '@/features/church/hero-art';
import {
  available,
  primaryLink,
  quietLink,
  SectionBody,
  SECTIONS,
} from '@/features/church/sections';

export default async function ChurchHome() {
  const site = await churchSite();
  if (!site) return null;
  const { church, announcements } = site;
  const shown = available(site);
  const order = (['services', 'about', 'events', 'sermons', 'outreach', 'contact'] as const).filter(
    (s) => shown.includes(s),
  );

  return (
    <>
      <section className="bg-brand text-white">
        <div className="on-ink mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[3fr_2fr] md:py-20">
          <div className="grid gap-6">
            <h1 className="text-4xl font-bold md:text-6xl">Welcome to {church.name}</h1>
            {church.welcome && (
              <p className="max-w-prose text-lg whitespace-pre-line md:text-xl">{church.welcome}</p>
            )}
            <div className="flex flex-wrap gap-3">
              <Link href="/visit" className={`${quietLink} text-ink`}>
                Plan your first visit
              </Link>
              <Link
                href="/pray"
                className="inline-flex min-h-11 items-center rounded-lg border border-white px-5 font-semibold"
              >
                Send a prayer request
              </Link>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      {announcements.length > 0 && (
        <section aria-labelledby="news" className="border-b border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-10">
            <h2 id="news" className="text-2xl font-bold">
              Announcements
            </h2>
            {announcements.map((a) => (
              <article key={a.id}>
                <h3 className="font-bold">{a.title}</h3>
                <p className="max-w-prose whitespace-pre-line text-muted">{a.body}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {order.map((s) => (
        <section key={s} aria-labelledby={s} className="mx-auto grid max-w-6xl gap-6 px-5 py-14">
          <h2 id={s} className="text-3xl font-bold">
            {SECTIONS[s]}
          </h2>
          <SectionBody site={site} section={s} />
        </section>
      ))}
      <div className="mx-auto max-w-6xl px-5 pb-16">
        <Link href="/help" className={primaryLink}>
          Need help? Tell us privately
        </Link>
      </div>
    </>
  );
}
