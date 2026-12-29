import type { Metadata } from 'next';
import { VisitForm } from '@/features/admin/visit-form';

export const metadata: Metadata = { title: 'Welcome' };

export default function VisitPage() {
  return <VisitForm />;
}
