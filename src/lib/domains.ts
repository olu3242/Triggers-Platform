import { publicEnv } from './env';

export const domains = Object.freeze({
  public: publicEnv.publicSiteUrl,
  app: publicEnv.appUrl,
  developer: publicEnv.developerUrl,
  api: publicEnv.apiUrl,
});

function urlFor(base: string, path = '/'): string {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Domain paths must be root-relative.');
  return new URL(path, `${base}/`).toString();
}

export const publicUrl = (path = '/') => urlFor(domains.public, path);
export const appUrl = (path = '/') => urlFor(domains.app, path);
export const developerUrl = (path = '/') => urlFor(domains.developer, path);
export const apiUrl = (path = '/') => urlFor(domains.api, path);
export const referralJoinUrl = (code: string) => {
  if (!/^TRG-[A-F0-9]{16}$/i.test(code)) throw new Error('Invalid referral code.');
  return appUrl(`/signup?ref=${encodeURIComponent(code.toUpperCase())}`);
};

export type Surface = 'public' | 'app' | 'developer';
const publicPaths = new Set(['/', '/how-it-works', '/trigger-types', '/pricing', '/triggers', '/success-stories', '/leaderboard', '/community', '/manifesto', '/about', '/careers', '/press', '/terms', '/community-guidelines', '/responsible-innovation', '/ai-safety', '/global-compliance', '/faq']);
const developerPrefixes = ['/docs', '/api', '/quickstart', '/authentication', '/agents', '/agentic-os', '/workflow-os', '/webhooks', '/integrations', '/sdk', '/changelog'];
const appPrefixes = ['/login', '/signup', '/dashboard', '/ideas', '/triggers', '/squads', '/funding', '/milestones', '/knowledge', '/notifications', '/settings', '/admin', '/auth', '/verify-migrations', '/reset-password'];

export function surfaceFor(hostname: string, path: string): Surface {
  if (hostname === new URL(domains.public).hostname || hostname === `www.${new URL(domains.public).hostname}`) return 'public';
  if (hostname === new URL(domains.developer).hostname || hostname === `www.${new URL(domains.developer).hostname}`) return 'developer';
  if (hostname === new URL(domains.app).hostname || hostname.endsWith('.triggersplatform.com')) return 'app';
  if (developerPrefixes.some(prefix => path === prefix || path.startsWith(`${prefix}/`))) return 'developer';
  if (publicPaths.has(path)) return 'public';
  if (appPrefixes.some(prefix => path === prefix || path.startsWith(`${prefix}/`))) return 'app';
  return 'public';
}

export const isPublicPath = (path: string) => publicPaths.has(path);
export const isDeveloperPath = (path: string) => path === '/' || developerPrefixes.some(prefix => path === prefix || path.startsWith(`${prefix}/`));
