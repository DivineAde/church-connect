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
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14">
      <h1 className="text-4xl font-bold">{SECTIONS[section as Section]}</h1>
      <SectionBody site={site} section={section as Section} level="h2" />
    </div>
  );
}
