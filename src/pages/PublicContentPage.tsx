import { appUrl, developerUrl, publicUrl } from '../lib/domains';

const content: Record<string, { title: string; body: string }> = {
  '/how-it-works': { title: 'How It Works', body: 'Ideas gather evidence and community conviction, become Triggers, and move through accountable execution with builders and squads.' },
  '/trigger-types': { title: 'Trigger Types', body: 'Explore civic, climate, education, health, technology, and community ideas designed for measurable public benefit.' },
  '/pricing': { title: 'Pricing', body: 'Community participation is open. Institutional and partner plans are being prepared; contact the Triggers team for current availability.' },
  '/triggers': { title: 'Active Triggers', body: 'Public Trigger discovery is in development. The authenticated platform remains the source of truth for current work.' },
  '/success-stories': { title: 'Success Stories', body: 'Verified impact stories will appear here as projects complete evidence-backed milestones.' },
  '/leaderboard': { title: 'Leaderboard', body: 'Public contribution rankings are not yet available. We will publish only governed, explainable measures.' },
  '/community': { title: 'Community', body: 'Join citizens, builders, institutions, and partners working together on consequential ideas.' },
  '/manifesto': { title: 'Manifesto', body: 'Ideas mobilize when people find one another, evidence grounds the work, and execution remains accountable.' },
  '/careers': { title: 'Careers', body: 'There are no public openings listed today. Check back as the Triggers ecosystem grows.' },
  '/press': { title: 'Press', body: 'For press and partnership inquiries, contact the Triggers team through the platform.' },
  '/responsible-innovation': { title: 'Responsible Innovation', body: 'Triggers requires lawful, peaceful, evidence-grounded work with human accountability for consequential decisions.' },
  '/ai-safety': { title: 'AI Safety Policy', body: 'AI assists reasoning; policies constrain it, evidence grounds it, and humans retain responsibility for consequential decisions.' },
  '/global-compliance': { title: 'Global Compliance', body: 'Triggers is designed to respect applicable law, privacy, institutional safeguards, and local operating requirements.' },
};

export function PublicContentPage({ path }: { path: string }) {
  const page = content[path];
  if (!page) return <SurfaceNotFound surface="public" />;
  return <main className="min-h-screen bg-ink text-bone px-6 py-24"><div className="max-w-3xl mx-auto"><a href={publicUrl('/')} className="text-fire font-mono uppercase">TRIGGERS</a><h1 className="font-barlow-condensed font-black uppercase text-6xl mt-12 mb-8">{page.title}</h1><p className="text-xl text-mist leading-relaxed">{page.body}</p><div className="flex gap-5 mt-12"><a href={appUrl('/signup?intent=create-trigger')} className="bg-fire px-6 py-3">Start a Trigger</a><a href={developerUrl('/docs')} className="border border-mist px-6 py-3">Developer Docs</a></div></div></main>;
}

export function SurfaceNotFound({ surface }: { surface: 'public' | 'app' | 'developer' }) {
  const copy = surface === 'developer' ? ['Documentation page not found', developerUrl('/docs'), 'Search Docs'] : surface === 'app' ? ['Workspace not found', appUrl('/'), 'Return to Dashboard'] : ['Page not found', publicUrl('/triggers'), 'Explore Triggers'];
  return <main className="min-h-screen bg-ink text-bone flex items-center justify-center px-6"><div><p className="font-mono text-fire">404</p><h1 className="text-5xl font-black uppercase my-5">{copy[0]}</h1><a href={copy[1]} className="underline">{copy[2]}</a></div></main>;
}
