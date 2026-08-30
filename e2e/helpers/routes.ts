export const PUBLIC_ROUTES = [
  { path: '/', heading: /ideas\s*mobilize.*futures\s*built/i },
  { path: '/how-it-works', heading: /how it works/i },
  { path: '/trigger-types', heading: /trigger types/i },
  { path: '/pricing', heading: /pricing/i },
  { path: '/api', heading: /api capability map/i },
  { path: '/triggers', heading: /active triggers/i },
  { path: '/success-stories', heading: /success stories/i },
  { path: '/leaderboard', heading: /leaderboard/i },
  { path: '/community', heading: /community/i },
  { path: '/manifesto', heading: /manifesto/i },
  { path: '/about', heading: /infrastructure.*future/i },
  { path: '/careers', heading: /careers/i },
  { path: '/press', heading: /press/i },
  { path: '/terms', heading: /terms of service/i },
  { path: '/community-guidelines', heading: /community guidelines/i },
  { path: '/responsible-innovation', heading: /responsible innovation/i },
  { path: '/ai-safety', heading: /ai safety policy/i },
  { path: '/global-compliance', heading: /global compliance/i },
] as const;

export const FOOTER_LINKS = [
  ['How It Works', 'https://jointriggers.com/how-it-works'], ['Trigger Types', 'https://jointriggers.com/trigger-types'], ['Pricing', 'https://jointriggers.com/pricing'], ['API Documentation', 'https://jointriggers.io/docs'],
  ['Active Triggers', 'https://jointriggers.com/triggers'], ['Success Stories', 'https://jointriggers.com/success-stories'], ['Leaderboard', 'https://jointriggers.com/leaderboard'], ['Community', 'https://jointriggers.com/community'],
  ['Manifesto', 'https://jointriggers.com/manifesto'], ['About', 'https://jointriggers.com/about'], ['Careers', 'https://jointriggers.com/careers'], ['Press', 'https://jointriggers.com/press'],
  ['Terms of Service', 'https://jointriggers.com/terms'], ['Community Guidelines', 'https://jointriggers.com/community-guidelines'], ['Responsible Innovation', 'https://jointriggers.com/responsible-innovation'], ['AI Safety Policy', 'https://jointriggers.com/ai-safety'], ['Global Compliance', 'https://jointriggers.com/global-compliance'],
] as const;
