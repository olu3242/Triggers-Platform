import { expect, test } from '@playwright/test';

const userAEmail = process.env.E2E_USER_A_EMAIL;
const userAPassword = process.env.E2E_USER_A_PASSWORD;
const mutationsAllowed = process.env.E2E_ALLOW_MUTATIONS === 'true';

test.beforeEach(() => {
  test.skip(!process.env.E2E_BASE_URL, 'SKIPPED_ENVIRONMENT: E2E_BASE_URL is not configured');
  test.skip(!userAEmail || !userAPassword, 'SKIPPED_CREDENTIAL: USER_A credentials are not configured');
  test.skip(!mutationsAllowed, 'SKIPPED_ENVIRONMENT: E2E_ALLOW_MUTATIONS must explicitly be true');
});

test('user A login and session restore use persisted hosted state', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel(/email/i).fill(userAEmail!);
  await page.getByLabel(/password/i).fill(userAPassword!);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByText('My Ideas', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('My Ideas', { exact: true })).toBeVisible();
});

test('unauthenticated hosted admin route is denied at the UI boundary', async ({ page }) => {
  await page.goto('/admin/users');
  await expect(page.getByText('User Management', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
});

test('authenticated Trigger submission persists after reload', async ({ page }) => {
  const title = `Hosted persistence Trigger ${Date.now()}`;
  await page.goto('/login');
  await page.getByLabel(/email/i).fill(userAEmail!);
  await page.getByLabel(/password/i).fill(userAPassword!);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByText('My Ideas', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'New Idea', exact: true }).click();
  await page.getByLabel('Trigger Title', { exact: true }).fill(title);
  await page.getByLabel('Trigger Type', { exact: true }).selectOption('civic');
  await page.getByLabel('Description', { exact: true }).fill(
    'Create safer pedestrian crossings around schools and transit stops.',
  );
  await page.getByRole('button', { name: 'Submit Trigger', exact: true }).click();
  await expect(page.getByText('Trigger submitted successfully.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(title, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Community', exact: true }).click();
  const ideaCard = page.getByRole('article').filter({ hasText: title });
  await expect(ideaCard).toBeVisible();
  const upwardVote = ideaCard.getByRole('button', { name: 'Upward Trigger', exact: true });
  await upwardVote.click();
  await expect(upwardVote).toBeDisabled();

  await page.reload();
  const persistedCard = page.getByRole('article').filter({ hasText: title });
  await expect(persistedCard.getByRole('button', { name: 'Upward Trigger', exact: true })).toBeDisabled();
});
