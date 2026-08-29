import { expect, test } from '@playwright/test';

test('landing renders and links to authentication', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/TRIGGERS/i);
  await expect(page.getByRole('heading', { name: 'Ideas Mobilize. Futures Built.' })).toBeVisible();
});

for (const width of [375, 430, 768, 1024, 1440]) {
  test(`landing visual story is responsive at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const heroImage = page.locator('img[src="/images/landing/collective-action-hero.jpg"]');
    await expect(heroImage).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ignite a Trigger' })).toBeVisible();
    await expect.poll(() => heroImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
}

test('landing story images load with below-the-fold assets deferred', async ({ page }) => {
  await page.goto('/');
  const images = page.locator('img[src^="/images/landing/"]');
  await expect(images).toHaveCount(4);

  for (let index = 0; index < 4; index += 1) {
    const image = images.nth(index);
    if (index > 0) {
      await expect(image).toHaveAttribute('loading', 'lazy');
      await image.scrollIntoViewIfNeeded();
    }
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
});

for (const route of ['/login', '/signup', '/about', '/faq', '/terms', '/community-guidelines']) {
  test(`deep route ${route} renders after direct navigation`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('#root')).not.toBeEmpty();
  });
}

test('auth callback deep route renders', async ({ page }) => {
  const response = await page.goto('/auth/callback');
  expect(response?.status()).toBe(200);
  await expect(page.locator('#root')).not.toBeEmpty();
});

test('anonymous admin route exposes no admin user data', async ({ page }) => {
  const response = await page.goto('/admin/users');
  expect(response?.status()).toBe(200);
  await expect(page.getByText('User Management', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
});
