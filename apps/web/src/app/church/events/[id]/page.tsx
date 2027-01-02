import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react';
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
    <article>
      <div className="on-ink relative overflow-hidden bg-brand text-white">
        <div className="dots-light absolute inset-0 opacity-60" aria-hidden />
        <div className="wide enter relative grid gap-4 py-14 sm:py-20">
          <Link
            href="/church/events"
            className="inline-flex min-h-11 items-center gap-2 justify-self-start text-white/85 hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden />
            All events
          </Link>
          <h1 className="max-w-4xl text-4xl font-medium sm:text-6xl">{event.title}</h1>
          <p className="text-lg text-white/90">{when(event.startsAt)}</p>
        </div>
      </div>
      <div className="grid gap-2 py-2 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-6 bg-bg p-6 sm:p-12">
          {event.imageId && (
            <img
              src={publicFile(event.imageId)}
              alt=""
              className="w-full rounded-card object-cover"
            />
          )}
          <p className="max-w-prose text-lg leading-relaxed whitespace-pre-line">
            {event.description}
          </p>
        </div>
        <div className="grid content-start gap-4 self-start bg-bg p-6 sm:p-8 lg:sticky lg:top-36">
          {[
            { icon: CalendarDays, label: 'When', value: when(event.startsAt) },
            { icon: MapPin, label: 'Where', value: event.location },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex gap-3 rounded-control bg-surface p-4">
              <Icon className="size-5 shrink-0 text-brand" aria-hidden />
              <div>
                <p className="text-sm text-muted">{label}</p>
                <p className="text-lg font-medium">{value}</p>
              </div>
            </div>
          ))}
          <Link href="/dashboard/events" className={`${primaryLink} justify-center`}>
            Sign in to register
          </Link>
        </div>
      </div>
    </article>
  );
}
