import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { churchSite } from '@/features/church/data';
import { available, type Section, SectionBody, SECTIONS } from '@/features/church/sections';

interface Props {
  params: Promise<{ section: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { title: SECTIONS[section as Section] };
}

export default async function ChurchSection({ params }: Props) {
  const { section } = await params;
  const site = await churchSite();
  if (!site) return null;
  if (!available(site).includes(section as Section)) notFound();
  return (
    <div className="grid gap-2 py-1">
      <div className="on-ink relative overflow-hidden bg-brand px-5 py-16 text-center text-white sm:py-24">
        <div className="dots-light absolute inset-0 opacity-60" aria-hidden />
        <h1 className="enter relative text-4xl font-medium sm:text-6xl">
          {SECTIONS[section as Section]}
        </h1>
        <p className="relative mt-3 text-white/85">{site.church.name}</p>
      </div>
      <div className="wide grid min-h-64 content-start gap-8 bg-bg py-10 sm:py-12">
        <SectionBody site={site} section={section as Section} level="h2" />
      </div>
    </div>
  );
}
