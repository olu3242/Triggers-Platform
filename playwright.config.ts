import { defineConfig, devices } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const hostedBaseUrl = process.env.E2E_BASE_URL;
function findWindowsBrowserFallback(): string | undefined {
  const browserRoot = process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ms-playwright');
  if (process.platform !== 'win32' || !browserRoot || !existsSync(browserRoot)) return undefined;

  const installations = readdirSync(browserRoot)
    .filter((name) => name.startsWith('chromium_headless_shell-'))
    .sort()
    .reverse();

  for (const installation of installations) {
    for (const relativePath of [
      ['chrome-headless-shell-win64', 'chrome-headless-shell.exe'],
      ['chrome-win', 'headless_shell.exe'],
    ]) {
      const candidate = join(browserRoot, installation, ...relativePath);
      if (existsSync(candidate)) return candidate;
    }
  }

  return undefined;
}

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || findWindowsBrowserFallback();

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 2,
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: hostedBaseUrl || 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'chromium', testIgnore: /landing-responsive\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    ...[
      ['mobile-375', 375, 812],
      ['mobile-430', 430, 932],
      ['tablet-768', 768, 1024],
      ['desktop-1024', 1024, 768],
      ['desktop-1440', 1440, 900],
    ].map(([name, width, height]) => ({
      name: String(name),
      testMatch: /landing-responsive\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: Number(width), height: Number(height) } },
    })),
  ],
  webServer: hostedBaseUrl ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
