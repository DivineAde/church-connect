import { expect, test } from '@playwright/test';
import { check } from './support';

const PAGES = [
  '/',
  '/about',
  '/modules',
  '/roles',
  '/security',
  '/questions',
  '/privacy',
  '/terms',
  '/church',
  '/church/contact',
  '/church/counselling',
  '/church/events',
  '/visit',
  '/pray',
  '/help',
  '/login',
  '/register',
  '/forgot-password',
];

for (const [name, size] of [
  ['desktop', { width: 1280, height: 800 }],
  ['phone', { width: 390, height: 844 }],
] as const) {
  test(`public pages are accessible and fit a ${name} screen`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(size);
    for (const path of PAGES) await check(page, path);
  });
}

test('signed-out visitors cannot reach the dashboard or the API', async ({ page, request }) => {
  await page.goto('/dashboard/members');
  await expect(page).toHaveURL(/\/login/);
  expect((await request.get('http://localhost:4000/api/v1/members')).status()).toBe(401);
});

test('pages send the security headers', async ({ request }) => {
  const headers = (await request.get('/login')).headers();
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
});
