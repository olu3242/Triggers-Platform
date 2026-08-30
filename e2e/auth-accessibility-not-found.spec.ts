import { expect, test } from '@playwright/test';
import { monitorBrowserHealth } from './helpers/browserHealth';

for (const path of ['/login', '/signup']) test(`${path} renders an auth form`, async ({ page }) => {
  const assertHealthy = monitorBrowserHealth(page);
  await page.goto(path);
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  assertHealthy();
});

test('callback without payload redirects only to canonical app login', async ({ page }) => {
  await page.route('https://app.triggersplatform.com/login', route => route.fulfill({ status: 200, body: 'canonical login' }));
  await page.goto('/auth/callback');
  await expect(page).toHaveURL('https://app.triggersplatform.com/login');
});

test('unknown public route has an intentional 404', async ({ page }) => {
  await page.goto('/this-route-does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore Triggers' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /ideas mobilize/i })).toHaveCount(0);
});

test('keyboard reaches and activates public controls with visible focus', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const focused = page.locator(':focus');
  await expect(focused).toBeVisible();
  expect(await focused.evaluate(element => element.matches('a,button'))).toBe(true);
  await page.keyboard.press('Enter');
});

test('cross-domain entry points are canonical and intent-safe', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Developers' })).toHaveAttribute('href', 'https://jointriggers.io/docs');
  await expect(page.getByRole('link', { name: 'Sign In', exact: true })).toHaveAttribute('href', 'https://app.triggersplatform.com/login');
  await expect(page.getByRole('link', { name: 'Start a Trigger', exact: true })).toHaveAttribute('href', 'https://app.triggersplatform.com/signup?intent=create-trigger');
});
