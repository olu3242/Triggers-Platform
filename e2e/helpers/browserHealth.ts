import { expect, type Page } from '@playwright/test';

export function monitorBrowserHealth(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const criticalFailures: string[] = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('requestfailed', request => {
    const url = new URL(request.url());
    const local = ['127.0.0.1', 'localhost'].includes(url.hostname);
    if (local && ['document', 'script', 'stylesheet', 'image'].includes(request.resourceType())) criticalFailures.push(`${request.resourceType()}: ${url.pathname}`);
  });
  return () => {
    expect(consoleErrors, 'unexpected browser console errors').toEqual([]);
    expect(pageErrors, 'uncaught page errors').toEqual([]);
    expect(criticalFailures, 'critical local resource failures').toEqual([]);
  };
}

export async function expectNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'global horizontal overflow').toBe(true);
}
