import type { NextConfig } from 'next';

const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
];

// Where the API really is. Set it when NEXT_PUBLIC_API_URL is the relative "/api/v1".
const apiOrigin = process.env.API_ORIGIN?.replace(/\/$/, '');
if (process.env.NEXT_PUBLIC_API_URL?.startsWith('/') && !apiOrigin) {
  throw new Error('API_ORIGIN is required when NEXT_PUBLIC_API_URL is a path');
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ['@churchconnect/ui'],
  rewrites: () =>
    Promise.resolve(
      apiOrigin ? [{ source: '/api/v1/:path*', destination: `${apiOrigin}/api/v1/:path*` }] : [],
    ),
  headers: () => Promise.resolve([{ source: '/:path*', headers }]),
};

export default nextConfig;
