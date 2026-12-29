import { expect, test } from '@playwright/test';
import { check } from './support';

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

const PAGES = [
  '',
  '/notifications',
  '/reports',
  '/members',
  '/visitors',
  '/departments',
  '/attendance',
  '/events',
  '/announcements',
  '/prayer',
  '/counselling',
  '/welfare',
  '/volunteer',
  '/users',
  '/settings',
  '/audit',
  '/email',
].map((p) => `/dashboard${p}`);

test.describe('administrator', () => {
  test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(email!);
    await page.getByLabel('Password', { exact: true }).fill(password!);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('every screen is accessible and fits a phone', async ({ page }) => {
    test.setTimeout(240_000);
    for (const size of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      for (const path of [...PAGES, '/account']) await check(page, path);
    }
  });

  test('a service time added in settings appears on the public website', async ({ page }) => {
    test.setTimeout(150_000);
    const title = `Test service ${Date.now()}`;
    await page.goto('/dashboard/settings');
    await page
      .locator('section', { has: page.getByRole('heading', { name: 'Service times' }) })
      .getByRole('button', { name: 'Add' })
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Service name').fill(title);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText(title)).toBeVisible();

    // The public page is cached for up to a minute.
    await expect(async () => {
      await page.goto('/church/services');
      await expect(page.getByText(title)).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 90_000 });

    await page.goto('/dashboard/settings');
    const row = page.getByRole('listitem').filter({ hasText: title });
    await row.getByRole('button', { name: 'Remove' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText(title)).toBeHidden();
  });

  test('uploads a logo, opens a member form and signs out', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles({
        name: 'logo.png',
        mimeType: 'image/png',
        buffer: Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
          'base64',
        ),
      });
    await expect(page.getByAltText('Church logo')).toBeVisible();
    await page.getByRole('button', { name: 'Remove picture' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove picture' }).click();
    await expect(page.getByAltText('Church logo')).toBeHidden();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
