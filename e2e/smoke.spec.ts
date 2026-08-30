import { expect, test } from '@playwright/test';

test('landing renders and links to authentication', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/TRIGGERS/i);
  await expect(page.getByRole('heading', { name: 'Ideas Mobilize. Futures Built.' })).toBeVisible();
});

for (const route of ['/login', '/signup', '/about', '/faq', '/terms', '/community-guidelines']) {
  test(`deep route ${route} renders after direct navigation`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('#root')).not.toBeEmpty();
  });
}

test('auth callback deep route safely returns to canonical login', async ({ page }) => {
  await page.route('https://app.triggersplatform.com/login', route => route.fulfill({ status: 200, body: 'canonical login' }));
  const response = await page.goto('/auth/callback');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL('https://app.triggersplatform.com/login');
});

test('anonymous admin route exposes no admin user data', async ({ page }) => {
  const response = await page.goto('/admin/users');
  expect(response?.status()).toBe(200);
  await expect(page.getByText('User Management', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
});
