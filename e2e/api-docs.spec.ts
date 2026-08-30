import { expect, test } from '@playwright/test';

test('API documentation is truthful, safe, and copyable', async ({ page }) => {
  await page.goto('/api');
  await expect(page.getByRole('heading', { name: 'API Capability Map' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /authentication and endpoint maturity/i })).toBeVisible();
  await expect(page.getByText('API_CUSTOM_DOMAIN: PARTIAL')).toBeVisible();
  const body = page.locator('body');
  await expect(body).not.toContainText('SUPABASE_SERVICE_ROLE_KEY');
  await expect(body).not.toContainText('OPENAI_API_KEY');
  await expect(body).not.toContainText('RESEND_API_KEY');
  await page.getByRole('button', { name: 'Copy API base' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
});
