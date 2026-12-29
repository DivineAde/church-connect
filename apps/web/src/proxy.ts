import { type NextRequest, NextResponse } from 'next/server';

/**
 * In production the browser calls the API through this app (see next.config.ts), so that sign-in
 * cookies are first-party. This tells the API who the visitor is, so its rate limits are per
 * person. Uploads are left out: they go straight through without being read here.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  // Never pass on what a visitor claimed about themselves.
  headers.delete('x-client-ip');
  headers.delete('x-proxy-secret');
  const secret = process.env.PROXY_SECRET;
  // Vercel sets x-forwarded-for to the visitor's address.
  const visitor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (secret && visitor) {
    headers.set('x-client-ip', visitor);
    headers.set('x-proxy-secret', secret);
  }
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ['/api/v1/((?!files).*)'] };
