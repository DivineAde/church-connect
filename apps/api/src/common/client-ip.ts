import { timingSafeEqual } from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';

/**
 * Behind the web app's proxy every request arrives from the proxy's own address, so rate limits
 * would be shared by everyone. The proxy names the visitor, and proves it is the proxy with a
 * shared secret. Without the right secret the header is ignored.
 */
export function clientIp(
  req: { headers: IncomingHttpHeaders; ip?: string },
  secret: string | undefined,
): string {
  const given = req.headers['x-proxy-secret'];
  const visitor = req.headers['x-client-ip'];
  if (secret && typeof given === 'string' && typeof visitor === 'string' && visitor) {
    const a = Buffer.from(given);
    const b = Buffer.from(secret);
    if (a.length === b.length && timingSafeEqual(a, b)) return visitor;
  }
  return req.ip ?? 'unknown';
}
