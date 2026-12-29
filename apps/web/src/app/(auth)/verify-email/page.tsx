import type { Metadata } from 'next';
import { VerifyScreen } from '@/features/auth/screens';

export const metadata: Metadata = { title: 'Verify email' };

export default function Page() {
  return <VerifyScreen />;
}
