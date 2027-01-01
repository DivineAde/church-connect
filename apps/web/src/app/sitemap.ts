import type { MetadataRoute } from 'next';
import { env } from '@/config/env';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    '',
    '/about',
    '/modules',
    '/roles',
    '/security',
    '/questions',
    '/church',
    '/visit',
    '/privacy',
    '/terms',
    '/register',
    '/login',
  ].map((path) => ({
    url: `${env.appUrl}${path}`,
  }));
}
