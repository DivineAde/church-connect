import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { churchSite, publicFile, when } from '@/features/church/data';
import { primaryLink } from '@/features/church/sections';

interface Props {
  params: Promise<{ id: string }>;
}

async function find(params: Props['params']) {
  const { id } = await params;
  const site = await churchSite();
  return { site, event: site?.events.find((e) => e.id === id) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { event } = await find(params);
  return { title: event?.title ?? 'Event', description: event?.description.slice(0, 160) };
}

export default async function ChurchEvent({ params }: Props) {
  const { site, event } = await find(params);
  if (!site) return null;
  if (!event) notFound();
  return (
    <article className="mx-auto grid max-w-[84rem] gap-4 px-2 py-2 sm:px-4 lg:grid-cols-[3fr_2fr]">
      <div className="grid content-start gap-6 bg-bg p-6 sm:p-12">
        {event.imageId && (
          <img
            src={publicFile(event.imageId)}
            alt=""
            className="w-full rounded-card object-cover"
          />
        )}
        <h1 className="text-4xl font-medium sm:text-6xl">{event.title}</h1>
        <p className="max-w-prose leading-relaxed whitespace-pre-line">{event.description}</p>
      </div>
      <div className="grid content-start gap-4 self-start bg-bg p-6 sm:p-8 lg:sticky lg:top-32">
        <div className="grid gap-1 bg-surface p-4 rounded-control">
          <p className="text-sm text-muted">When</p>
          <p className="text-lg font-medium">{when(event.startsAt)}</p>
        </div>
        <div className="grid gap-1 bg-surface p-4 rounded-control">
          <p className="text-sm text-muted">Where</p>
          <p className="text-lg font-medium">{event.location}</p>
        </div>
        <Link href="/dashboard/events" className={`${primaryLink} justify-center`}>
          Sign in to register
        </Link>
      </div>
    </article>
  );
}
