import type { Metadata } from 'next';
import { ResetScreen } from '@/features/auth/screens';

export const metadata: Metadata = { title: 'Reset password' };

export default function Page() {
  return <ResetScreen />;
}
