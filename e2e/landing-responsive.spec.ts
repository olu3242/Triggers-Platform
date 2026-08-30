import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, monitorBrowserHealth } from './helpers/browserHealth';

test('landing remains usable without global overflow', async ({ page }) => {
  const assertHealthy = monitorBrowserHealth(page);
  await page.goto('/');
  await expect(page.getByRole('navigation').getByRole('img', { name: 'TRIGGERS' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /ignite a trigger/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /see how it works/i })).toBeVisible();
  await expect(page.locator('footer')).toBeVisible();
  await expectNoHorizontalOverflow(page);
  assertHealthy();
});

test('mobile menu opens, activates, and closes', async ({ page }, testInfo) => {
  test.skip(testInfo.project.use.viewport!.width > 430, 'mobile-only interaction');
  await page.goto('/');
  await page.getByRole('button', { name: /open navigation/i }).click();
  await expect(page.getByRole('button', { name: 'How It Works', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'How It Works', exact: true }).click();
  await expect(page.locator('#how')).toBeInViewport();
  await expect(page.getByRole('button', { name: 'How It Works', exact: true })).toBeHidden();
});
