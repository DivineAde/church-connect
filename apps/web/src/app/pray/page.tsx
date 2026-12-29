import type { Metadata } from 'next';
import { PublicPrayer } from '@/features/pastoral/public-prayer';

export const metadata: Metadata = { title: 'Prayer request' };

export default function PrayPage() {
  return <PublicPrayer />;
}
