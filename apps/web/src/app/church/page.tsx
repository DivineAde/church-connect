import Link from 'next/link';
import { churchSite } from '@/features/church/data';
import { HeroArt } from '@/features/church/hero-art';
import { available, quietLink, SectionBody, SECTIONS } from '@/features/church/sections';

export default async function ChurchHome() {
  const site = await churchSite();
  if (!site) return null;
  const { church, announcements } = site;
  const shown = available(site);
  const order = (['services', 'about', 'events', 'sermons', 'outreach', 'contact'] as const).filter(
    (s) => shown.includes(s),
  );

  return (
    <div className="mx-auto grid max-w-[84rem] gap-4 px-2 py-2 sm:px-4">
      <section className="bg-brand text-white">
        <div className="on-ink relative grid items-center gap-10 overflow-hidden px-6 py-16 sm:px-12 md:grid-cols-[3fr_2fr] md:py-24">
          <div className="dots-light absolute inset-0 opacity-60" aria-hidden />
          <div className="enter relative grid gap-6">
            <h1 className="text-5xl leading-[1.05] font-medium md:text-7xl">
              Welcome to {church.name}
            </h1>
            {church.welcome && (
              <p className="max-w-prose text-lg whitespace-pre-line text-white/90 md:text-xl">
                {church.welcome}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <Link href="/visit" className={`${quietLink} text-ink`}>
                Plan your first visit
              </Link>
              <Link
                href="/pray"
                className="inline-flex min-h-11 items-center border border-white/60 bg-white/10 px-5 font-medium hover:bg-white/20 rounded-btn"
              >
                Send a prayer request
              </Link>
            </div>
          </div>
          <div className="relative">
            <HeroArt />
          </div>
        </div>
      </section>

      {announcements.length > 0 && (
        <section aria-labelledby="news" className="bg-bg p-6 sm:p-12">
          <h2 id="news" className="text-3xl font-medium sm:text-4xl">
            Announcements
          </h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {announcements.map((a) => (
              <article key={a.id} data-reveal className="rounded-card border border-line p-5">
                <h3 className="text-xl font-medium">{a.title}</h3>
                <p className="mt-2 max-w-prose whitespace-pre-line text-muted">{a.body}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {order.map((s) => (
        <section key={s} aria-labelledby={s} className="grid gap-8 bg-bg p-6 sm:p-12">
          <h2 id={s} data-reveal className="text-3xl font-medium sm:text-5xl">
            {SECTIONS[s]}
          </h2>
          <SectionBody site={site} section={s} />
        </section>
      ))}
      <div
        data-reveal
        className="grad-dusk on-ink grid justify-items-center gap-6 px-6 py-20 text-center text-white"
      >
        <p className="max-w-xl text-3xl font-medium sm:text-4xl">
          Going through something hard? You can tell us privately.
        </p>
        <Link href="/help" className={`${quietLink} text-ink`}>
          Need help? Tell us privately
        </Link>
      </div>
    </div>
  );
}
