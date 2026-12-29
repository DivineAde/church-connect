import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import '@/styles/globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { env } from '@/config/env';
import { AppProviders } from '@/providers/app-providers';

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: `${env.brandName}: church management software`,
    template: `%s | ${env.brandName}`,
  },
  description:
    'Membership, visitor follow-up, attendance, events and pastoral care in one private system for your church.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <a
          href="#main"
          className="sr-only rounded-lg bg-lamp p-3 text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
