import Link from 'next/link';
import type { ReactNode } from 'react';
import { type ChurchSite, publicFile, when } from './data';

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

const action = 'inline-flex min-h-11 items-center rounded-lg px-5 font-semibold';
export const primaryLink = `${action} bg-brand text-white hover:brightness-90`;
export const quietLink = `${action} border border-line-strong bg-bg hover:bg-surface`;

// Entries sit one level under their section's heading, wherever that section appears.
type Level = 'h2' | 'h3';

function Entries({ list, level: Heading }: { list: ChurchSite['content']; level: Level }) {
  return (
    <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
      {list.map((c) => (
        <li key={c.id} className="bg-bg p-6 last:odd:sm:col-span-2">
          <Heading className="text-xl font-bold">{c.title}</Heading>
          {c.subtitle && <p className="font-medium text-brand">{c.subtitle}</p>}
          {c.body && <p className="mt-2 max-w-prose whitespace-pre-line text-muted">{c.body}</p>}
          {c.url && (
            <a
              href={c.url}
              rel="noopener noreferrer"
              target="_blank"
              className="mt-2 inline-flex min-h-11 items-center text-brand underline"
            >
              Open {c.title}
            </a>
          )}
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
    <ul className="divide-y divide-line border-y border-line">
      {events.map((e) => (
        <li key={e.id} className="flex flex-wrap items-center gap-5 py-5">
          {e.imageId && (
            // Served by the API, which decides what is public.
            <img
              src={publicFile(e.imageId)}
              alt=""
              loading="lazy"
              className="h-28 w-44 rounded-lg object-cover max-sm:h-48 max-sm:w-full"
            />
          )}
          <div className="min-w-0 flex-1">
            <Heading className="text-xl font-bold">
              <Link href={`/church/events/${e.id}`} className="underline-offset-4 hover:underline">
                {e.title}
              </Link>
            </Heading>
            <p className="font-medium text-brand">{when(e.startsAt)}</p>
            <p className="text-muted">{e.location}</p>
          </div>
        </li>
      ))}
    </ul>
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
        <p className="max-w-prose text-lg leading-relaxed whitespace-pre-line">{church.about}</p>
      );
    case 'services':
      return <Entries list={items(site, 'SERVICE')} level={level} />;
    case 'sermons':
      return <Entries list={items(site, 'SERMON')} level={level} />;
    case 'outreach':
      return <Entries list={items(site, 'OUTREACH')} level={level} />;
    case 'leadership':
      return <Entries list={items(site, 'LEADER')} level={level} />;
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
      return (
        <div className="grid gap-4">
          <address className="grid gap-1 text-lg not-italic">
            {church.address && <span>{church.address}</span>}
            {church.phone && (
              <a
                className="inline-flex min-h-11 items-center underline"
                href={`tel:${church.phone}`}
              >
                {church.phone}
              </a>
            )}
            {church.email && (
              <a
                className="inline-flex min-h-11 items-center underline"
                href={`mailto:${church.email}`}
              >
                {church.email}
              </a>
            )}
            {!church.address && !church.phone && !church.email && (
              <span className="text-muted">Contact details have not been added yet.</span>
            )}
          </address>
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
}
