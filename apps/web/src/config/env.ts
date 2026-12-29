// Next inlines NEXT_PUBLIC_ values only when each is written out in full.
function required(name: string, value: string | undefined, fallback: string): string {
  if (value) return value;
  if (process.env.NODE_ENV === 'production') throw new Error(`${name} is not set`);
  return fallback;
}

export const env = {
  apiUrl: required(
    'NEXT_PUBLIC_API_URL',
    process.env.NEXT_PUBLIC_API_URL,
    'http://localhost:4000/api/v1',
  ),
  appUrl: required('NEXT_PUBLIC_APP_URL', process.env.NEXT_PUBLIC_APP_URL, 'http://localhost:3000'),
  brandName: process.env.NEXT_PUBLIC_BRAND_NAME || 'ChurchConnect',
};
