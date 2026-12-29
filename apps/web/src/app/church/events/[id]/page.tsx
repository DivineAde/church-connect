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
    <article className="mx-auto grid max-w-3xl justify-items-start gap-5 px-5 py-14">
      {event.imageId && (
        <img src={publicFile(event.imageId)} alt="" className="w-full rounded-2xl object-cover" />
      )}
      <h1 className="text-4xl font-bold">{event.title}</h1>
      <p className="text-lg font-medium text-brand">
        {when(event.startsAt)}
        <br />
        {event.location}
      </p>
      <p className="max-w-prose whitespace-pre-line">{event.description}</p>
      <Link href="/dashboard/events" className={primaryLink}>
        Sign in to register
      </Link>
    </article>
  );
}
