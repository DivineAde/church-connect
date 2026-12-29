import type { Metadata } from 'next';
import { PublicHelp } from '@/features/community/public-help';

export const metadata: Metadata = { title: 'Ask for help' };

export default function HelpPage() {
  return <PublicHelp />;
}
