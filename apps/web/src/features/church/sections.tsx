import { ArrowUpRight, Clock, HandHeart, Mail, MapPin, Phone, Play } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Window } from './art';
import { type ChurchSite, day, publicFile, when } from './data';

export const SECTIONS = {
  about: 'About us',
  services: 'Service times',
  events: 'Events',
  sermons: 'Sermons',
  outreach: 'Outreach',
  leadership: 'Leadership',
  counselling: 'Counselling',
  contact: 'Contact',
} as const;

export type Section = keyof typeof SECTIONS;

const items = (site: ChurchSite, kind: ChurchSite['content'][number]['kind']) =>
  site.content.filter((c) => c.kind === kind);

/** Sections with nothing to say are left out of the site and its menu. */
export function available(site: ChurchSite): Section[] {
  const has: Record<Section, boolean> = {
    about: Boolean(site.church.about),
    services: items(site, 'SERVICE').length > 0,
    events: true,
    sermons: items(site, 'SERMON').length > 0,
    outreach: items(site, 'OUTREACH').length > 0,
    leadership: items(site, 'LEADER').length > 0,
    counselling: true,
    contact: true,
  };
  return (Object.keys(SECTIONS) as Section[]).filter((s) => has[s]);
}

const action = 'inline-flex min-h-11 items-center rounded-btn px-5 font-medium';
export const primaryLink = `${action} bg-brand text-white shadow-soft hover:brightness-90`;
export const quietLink = `${action} border border-line bg-bg shadow-soft hover:bg-surface`;

// Entries sit one level under their section's heading, wherever that section appears.
type Level = 'h2' | 'h3';
type List = ChurchSite['content'];

const card =
  'rounded-card border border-line bg-bg transition hover:-translate-y-1 hover:shadow-lift';

const Open = ({ url, title }: { url: string; title: string }) => (
  <a
    href={url}
    rel="noopener noreferrer"
    target="_blank"
    className={`${quietLink} mt-auto justify-center gap-2`}
  >
    Open {title}
    <ArrowUpRight className="size-4" aria-hidden />
  </a>
);

/** Service times read like a timetable. */
function Services({ list, level: Heading }: { list: List; level: Level }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {list.map((c) => (
        <li key={c.id} data-reveal className={`${card} flex flex-col gap-4 p-6`}>
          <span className="grid size-12 place-items-center rounded-tile bg-brand text-white">
            <Clock className="size-6" aria-hidden />
          </span>
          <Heading className="text-2xl font-medium">{c.title}</Heading>
          {c.subtitle && <p className="text-3xl font-medium text-brand">{c.subtitle}</p>}
          {c.body && <p className="whitespace-pre-line text-muted">{c.body}</p>}
          {c.url && <Open url={c.url} title={c.title} />}
        </li>
      ))}
    </ul>
  );
}

function Sermons({ list, level: Heading }: { list: List; level: Level }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((c) => (
        <li key={c.id} data-reveal className={`${card} flex flex-col gap-3 p-2`}>
          <div className="grad-dusk grid h-40 place-items-center rounded-tile" aria-hidden>
            <span className="grid size-14 place-items-center rounded-full bg-white text-ink">
              <Play className="size-6 translate-x-0.5" />
            </span>
          </div>
          <div className="grid gap-1 p-3">
            {c.subtitle && <p className="text-sm font-medium text-brand">{c.subtitle}</p>}
            <Heading className="text-xl font-medium">{c.title}</Heading>
            {c.body && <p className="whitespace-pre-line text-muted">{c.body}</p>}
          </div>
          {c.url && <Open url={c.url} title={c.title} />}
        </li>
      ))}
    </ul>
  );
}

/** Leaders and outreach: initials or a mark stand where a photograph would. */
function Entries({ list, level: Heading, people }: { list: List; level: Level; people?: boolean }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((c) => (
        <li key={c.id} data-reveal className={`${card} flex flex-col gap-4 p-6`}>
          <span
            aria-hidden
            className="grid size-16 place-items-center rounded-full bg-surface text-2xl font-medium text-brand uppercase"
          >
            {people ? (
              c.title
                .split(/\s+/)
                .slice(-2)
                .map((w) => w[0])
                .join('')
            ) : (
              <HandHeart className="size-7" />
            )}
          </span>
          <div>
            <Heading className="text-2xl font-medium">{c.title}</Heading>
            {c.subtitle && <p className="text-sm font-medium text-brand">{c.subtitle}</p>}
          </div>
          {c.body && <p className="whitespace-pre-line text-muted">{c.body}</p>}
          {c.url && <Open url={c.url} title={c.title} />}
        </li>
      ))}
    </ul>
  );
}

export function EventList({
  events,
  level: Heading,
}: {
  events: ChurchSite['events'];
  level: Level;
}) {
  if (!events.length) {
    return <p className="text-muted">No upcoming events have been announced.</p>;
  }
  return (
    <ul className="grid gap-3">
      {events.map((e) => (
        <li key={e.id} data-reveal className={`${card} flex flex-wrap items-center gap-5 p-4`}>
          <span
            aria-hidden
            className="grid size-24 shrink-0 place-content-center rounded-tile bg-brand text-center text-white"
          >
            <span className="text-4xl leading-none font-medium">{day(e.startsAt).date}</span>
            <span className="text-sm">{day(e.startsAt).month}</span>
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <Heading className="text-2xl font-medium">
              <Link href={`/church/events/${e.id}`} className="underline-offset-4 hover:underline">
                {e.title}
              </Link>
            </Heading>
            <p className="font-medium text-brand">{when(e.startsAt)}</p>
            <p className="flex items-center gap-1.5 text-muted">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {e.location}
            </p>
          </div>
          {e.imageId && (
            // Served by the API, which decides what is public.
            <img
              src={publicFile(e.imageId)}
              alt=""
              loading="lazy"
              className="h-28 w-44 rounded-tile object-cover max-sm:h-48 max-sm:w-full"
            />
          )}
        </li>
      ))}
    </ul>
  );
}

function Contact({ site }: { site: ChurchSite }) {
  const { address, phone, email } = site.church;
  const rows = [
    address && {
      icon: MapPin,
      label: 'Find us',
      value: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    },
    phone && { icon: Phone, label: 'Call us', value: phone, href: `tel:${phone}` },
    email && { icon: Mail, label: 'Write to us', value: email, href: `mailto:${email}` },
  ].filter((row) => !!row);
  return (
    <div className="grid gap-5">
      {rows.length === 0 ? (
        <p className="text-muted">Contact details have not been added yet.</p>
      ) : (
        <address className="grid gap-3 not-italic md:grid-cols-3">
          {rows.map(({ icon: Icon, label, value, href }) => (
            <a key={label} href={href} className={`${card} grid content-start gap-2 p-6`}>
              <Icon className="size-6 text-brand" aria-hidden />
              <span className="text-sm text-muted">{label}</span>
              <span className="text-lg font-medium break-words">{value}</span>
            </a>
          ))}
        </address>
      )}
      <div className="flex flex-wrap gap-3">
        <Link href="/visit" className={primaryLink}>
          Plan your first visit
        </Link>
        <Link href="/help" className={quietLink}>
          Ask for help
        </Link>
      </div>
    </div>
  );
}

export function SectionBody({
  site,
  section,
  level = 'h3',
}: {
  site: ChurchSite;
  section: Section;
  level?: Level;
}): ReactNode {
  const { church } = site;
  switch (section) {
    case 'about':
      return (
        <div className="grid items-center gap-10 md:grid-cols-[3fr_2fr]">
          <p className="max-w-prose text-xl leading-relaxed whitespace-pre-line">{church.about}</p>
          <Window className="mx-auto h-80 w-full max-w-64 shadow-lift" />
        </div>
      );
    case 'services':
      return <Services list={items(site, 'SERVICE')} level={level} />;
    case 'sermons':
      return <Sermons list={items(site, 'SERMON')} level={level} />;
    case 'outreach':
      return <Entries list={items(site, 'OUTREACH')} level={level} />;
    case 'leadership':
      return <Entries list={items(site, 'LEADER')} level={level} people />;
    case 'events':
      return <EventList events={site.events} level={level} />;
    case 'counselling':
      return (
        <div className="grid justify-items-start gap-4">
          <p className="max-w-prose text-lg">
            Speak to a pastor or counsellor in confidence. Sign in to ask for an appointment; only
            the people caring for you can read your reason.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/counselling" className={primaryLink}>
              Ask for an appointment
            </Link>
            <Link href="/pray" className={quietLink}>
              Send a prayer request
            </Link>
          </div>
        </div>
      );
    case 'contact':
      return <Contact site={site} />;
  }
}
