import { expect, test } from '@playwright/test';
import { monitorBrowserHealth } from './helpers/browserHealth';
import { PUBLIC_ROUTES } from './helpers/routes';

for (const route of PUBLIC_ROUTES) {
  test(`${route.path} loads directly and survives reload`, async ({ page }) => {
    const assertHealthy = monitorBrowserHealth(page);
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(route.heading);
    expect(await page.locator('.vite-error-overlay').count()).toBe(0);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(route.heading);
    assertHealthy();
  });
}
