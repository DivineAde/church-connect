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
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Sets the saved theme before the first paint, so the page does not flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'light'}catch(e){}",
          }}
        />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        {/* Satoshi, served by Fontshare under its free font licence. */}
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap"
        />
      </head>
      <body className="antialiased">
        <a
          href="#main"
          className="sr-only bg-ink p-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
