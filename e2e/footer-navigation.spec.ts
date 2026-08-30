import { expect, test } from '@playwright/test';
import { FOOTER_LINKS } from './helpers/routes';

test('landing footer exposes all 17 canonical destinations', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('footer');
  await expect(footer).toBeVisible();
  await expect(footer.getByRole('link')).toHaveCount(23);
  for (const [label, destination] of FOOTER_LINKS) {
    await expect(footer.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', destination);
  }
});

test('representative same-surface footer routes render at their target path', async ({ page }) => {
  test.setTimeout(90_000);
  for (const [label, destination] of FOOTER_LINKS.filter(([, href]) => href.startsWith('https://jointriggers.com'))) {
    await page.goto(new URL(destination).pathname);
    await expect(page.getByRole('heading', { level: 1 }).first(), label).toBeVisible();
  }
});
