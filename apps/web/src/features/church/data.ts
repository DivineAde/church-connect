import { connection } from 'next/server';
import { env } from '@/config/env';

export interface ChurchSite {
  church: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    welcome: string | null;
    about: string | null;
    accent: string | null;
    logoId: string | null;
  };
  content: {
    id: string;
    kind: 'SERVICE' | 'LEADER' | 'SERMON' | 'OUTREACH';
    title: string;
    subtitle: string | null;
    body: string | null;
    url: string | null;
  }[];
  events: {
    id: string;
    title: string;
    description: string;
    location: string;
    startsAt: string;
    endsAt: string;
    imageId: string | null;
  }[];
  announcements: { id: string; title: string; body: string; publishAt: string }[];
}

/** What the church has published. Null if the API cannot be reached. */
export async function churchSite(): Promise<ChurchSite | null> {
  await connection();
  try {
    // This runs on the web server, which needs the API's full address.
    const api = process.env.API_ORIGIN ? `${process.env.API_ORIGIN}/api/v1` : env.apiUrl;
    const response = await fetch(`${api}/public/church`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) return null;
    return ((await response.json()) as { data: ChurchSite }).data;
  } catch {
    return null;
  }
}

export const publicFile = (id: string) => `${env.apiUrl}/files/public/${id}`;

// The church keeps Lagos time wherever the visitor is.
export const when = (value: string) =>
  new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  }).format(new Date(value));

/** The pieces of an event date, for a calendar tile. */
export function day(value: string) {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-NG', { ...options, timeZone: 'Africa/Lagos' }).format(
      new Date(value),
    );
  return { date: part({ day: 'numeric' }), month: part({ month: 'short' }) };
}
