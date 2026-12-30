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
    <div className="mx-auto grid max-w-[84rem] gap-4 px-2 py-2 sm:px-4">
      <div className="relative overflow-hidden bg-bg px-5 py-16 text-center">
        <div className="dots absolute inset-0" aria-hidden />
        <h1 className="headline enter relative text-4xl font-medium sm:text-6xl">
          {SECTIONS[section as Section]}
        </h1>
      </div>
      <div className="grid min-h-64 content-start gap-8 bg-bg p-6 sm:p-12">
        <SectionBody site={site} section={section as Section} level="h2" />
      </div>
    </div>
  );
}
