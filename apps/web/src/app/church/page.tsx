import { ArrowRight, HandHeart, Heart, MessagesSquare, Sunrise } from 'lucide-react';
import Link from 'next/link';
import { churchSite } from '@/features/church/data';
import { Window } from '@/features/church/art';
import { available, quietLink, SectionBody, SECTIONS } from '@/features/church/sections';

const PATHS = [
  { href: '/visit', icon: Sunrise, title: 'I am new', text: 'Tell us you are coming.' },
  { href: '/pray', icon: Heart, title: 'Pray with me', text: 'Send a request in confidence.' },
  {
    href: '/church/counselling',
    icon: MessagesSquare,
    title: 'Talk to someone',
    text: 'Ask for counselling.',
  },
  { href: '/help', icon: HandHeart, title: 'I need help', text: 'Tell us privately.' },
];

export default async function ChurchHome() {
  const site = await churchSite();
  if (!site) return null;
  const { church, announcements } = site;
  const shown = available(site);
  const service = site.content.find((c) => c.kind === 'SERVICE');
  const order = (['services', 'about', 'events', 'sermons', 'outreach', 'contact'] as const).filter(
    (s) => shown.includes(s),
  );

  return (
    <div className="grid gap-2 py-1">
      <section className="bg-brand text-white">
        <div className="on-ink relative grid items-center gap-10 overflow-hidden wide py-16 md:grid-cols-[3fr_2fr] md:py-24">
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
          <div className="enter relative mx-auto w-full max-w-sm pb-8 max-md:hidden">
            <Window className="h-[26rem] w-full shadow-lift" />
            {service && (
              <div className="absolute bottom-0 -left-6 max-w-[85%] rounded-card bg-bg p-4 text-ink shadow-lift">
                <p className="text-sm text-muted">Join us</p>
                <p className="text-lg font-medium">{service.title}</p>
                {service.subtitle && <p className="font-medium text-brand">{service.subtitle}</p>}
              </div>
            )}
          </div>
        </div>
      </section>

      <nav aria-label="How can we help" className="wide bg-bg py-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PATHS.map(({ href, icon: Icon, title, text }) => (
            <li key={href} className="grid">
              <Link
                href={href}
                className="group grid content-start gap-3 rounded-card border border-line p-5 transition hover:-translate-y-1 hover:bg-surface hover:shadow-lift"
              >
                <span className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-tile bg-brand text-white">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <ArrowRight className="size-5 transition group-hover:translate-x-1" aria-hidden />
                </span>
                <span className="text-xl font-medium">{title}</span>
                <span className="text-sm text-muted">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {announcements.length > 0 && (
        <section aria-labelledby="news" className="wide bg-bg py-10 sm:py-12">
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
        <section key={s} aria-labelledby={s} className="wide grid gap-8 bg-bg py-10 sm:py-12">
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
