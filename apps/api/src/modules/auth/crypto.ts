import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const randomToken = () => randomBytes(32).toString('base64url');

/** Fast hashing is right for 256-bit random tokens. Passwords use Argon2id. */
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

const sign = (value: string, secret: string) =>
  createHmac('sha256', secret).update(value).digest('base64url');

export function createCsrfToken(secret: string): string {
  const value = randomToken();
  return `${value}.${sign(value, secret)}`;
}

export function isSignedCsrfToken(token: string, secret: string): boolean {
  const [value, signature] = token.split('.');
  return Boolean(value && signature && safeEqual(signature, sign(value, secret)));
}
