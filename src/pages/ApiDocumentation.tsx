import { useState } from 'react';
import { Code, Key, ArrowLeft, Copy, Check } from 'lucide-react';

interface EndpointItem {
  name: string;
  method: string;
  endpoint: string;
  description: string;
  auth: string;
  body?: Record<string, string>;
  params?: Record<string, string>;
}

interface EndpointSection {
  category: string;
  items: EndpointItem[];
}

export function ApiDocumentation() {
  const [copiedEndpoint, setCopiedEndpoint] = useState<string | null>(null);

  const copyToClipboard = (text: string, endpoint: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEndpoint(endpoint);
    setTimeout(() => setCopiedEndpoint(null), 2000);
  };

  const endpoints: EndpointSection[] = [
    {
      category: 'Ideas & Triggers',
      items: [
        {
          name: 'Submit Idea',
          method: 'POST',
          endpoint: '/ideas',
          description: 'Submit a new idea to the platform',
          auth: 'Required',
          body: {
            title: 'string',
            description: 'string',
            category: 'string'
          }
        },
        {
          name: 'Get Ideas',
          method: 'GET',
          endpoint: '/ideas',
          description: 'Retrieve all ideas sorted by votes',
          auth: 'Optional',
          params: {
            limit: 'number (optional)',
            offset: 'number (optional)'
          }
        },
        {
          name: 'Cast or Switch Community Signal',
          method: 'POST',
          endpoint: '/rest/v1/rpc/cast_community_signal',
          description: 'Atomically cast or switch the authenticated user’s Upward or Try Again signal',
          auth: 'Required',
          body: {
            p_idea_id: 'uuid',
            p_signal: 'upward | try_again',
            p_idempotency_key: 'unique string'
          }
        },
        {
          name: 'Get Triggers',
          method: 'GET',
          endpoint: '/innovation_triggers',
          description: 'Get all active triggers',
          auth: 'Optional',
          params: {
            stage: 'string (optional)',
            limit: 'number (optional)'
          }
        }
      ]
    },
    {
      category: 'Squads & Collaboration',
      items: [
        {
          name: 'Redeem Squad Invitation',
          method: 'POST',
          endpoint: '/rest/v1/rpc/redeem_growth_invitation',
          description: 'Redeem an account-bound, purpose-bound invitation; actor identity comes from the JWT',
          auth: 'Required',
          body: {
            p_token: 'secret token',
            p_purpose: 'squad_membership',
            p_idempotency_key: 'unique string'
          }
        },
        {
          name: 'Get Squad Members',
          method: 'GET',
          endpoint: '/squads',
          description: 'Get squad members for a trigger',
          auth: 'Optional',
          params: {
            trigger_id: 'uuid'
          }
        }
      ]
    },
    {
      category: 'Edge Functions',
      items: [
        {
          name: 'Score Idea',
          method: 'POST',
          endpoint: '/functions/v1/score-idea',
          description: 'AI-powered impact scoring for ideas',
          auth: 'Required',
          body: {
            title: 'string',
            description: 'string',
            category: 'string'
          }
        },
        {
          name: 'Refine Idea',
          method: 'POST',
          endpoint: '/functions/v1/refine-idea',
          description: 'Get AI suggestions to improve an idea',
          auth: 'Required',
          body: {
            idea_id: 'uuid',
            current_title: 'string',
            current_description: 'string'
          }
        },
        {
          name: 'Generate Squad Matches',
          method: 'POST',
          endpoint: '/functions/v1/generate-squad-matches',
          description: 'Match builders with trigger opportunities',
          auth: 'Required',
          body: {
            trigger_id: 'uuid'
          }
        }
      ]
    },
    {
      category: 'Knowledge & Search',
      items: [
        {
          name: 'Extract Knowledge',
          method: 'POST',
          endpoint: '/functions/v1/extract-knowledge',
          description: 'Extract structured knowledge from content',
          auth: 'Required',
          body: {
            content: 'string',
            source: 'string'
          }
        },
        {
          name: 'Search Knowledge',
          method: 'POST',
          endpoint: '/functions/v1/search-knowledge',
          description: 'Search the knowledge base',
          auth: 'Optional',
          body: {
            query: 'string'
          }
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-ink">
      <div className="border-b" style={{ borderColor: 'rgba(245,240,232,0.08)' }}>
        <div className="max-w-6xl mx-auto px-6 py-8">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-mist hover:text-fire transition-colors mb-6 font-mono text-xs uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </a>
          <div className="flex items-start gap-6">
            <div className="w-16 h-16 flex items-center justify-center bg-[rgba(255,59,31,0.1)]" style={{ border: '2px solid rgba(255,59,31,0.3)' }}>
              <Code className="w-8 h-8 text-fire" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="font-barlow-condensed font-black text-6xl uppercase tracking-tight mb-3">
                API <span className="text-fire">Documentation</span>
              </h1>
              <p className="text-lg text-mist leading-relaxed max-w-2xl">
                Build with TRIGGERS. Access our platform programmatically to create ideas, manage triggers, coordinate squads, and integrate innovation workflows into your applications.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="p-6 bg-charcoal border border-steel">
            <Key className="w-8 h-8 text-fire mb-4" strokeWidth={1.5} />
            <h3 className="font-barlow-condensed font-bold text-xl uppercase tracking-wide mb-2">Authentication</h3>
            <p className="text-sm text-mist leading-relaxed mb-4">
              Use your Supabase anon key for public endpoints. Authentication requires a valid user session token.
            </p>
            <code className="text-xs text-spark bg-ink p-2 block break-all">
              Authorization: Bearer YOUR_TOKEN
            </code>
          </div>

          <div className="p-6 bg-charcoal border border-steel">
            <Code className="w-8 h-8 text-fire mb-4" strokeWidth={1.5} />
            <h3 className="font-barlow-condensed font-bold text-xl uppercase tracking-wide mb-2">Base URL</h3>
            <p className="text-sm text-mist leading-relaxed mb-4">
              All API requests should be made to your Supabase project URL with the appropriate endpoint.
            </p>
            <code className="text-xs text-spark bg-ink p-2 block break-all">
              https://YOUR_PROJECT.supabase.co
            </code>
          </div>

          <div className="p-6 bg-charcoal border border-steel">
            <div className="w-8 h-8 flex items-center justify-center bg-[rgba(255,59,31,0.1)] mb-4" style={{ border: '1px solid rgba(255,59,31,0.3)' }}>
              <span className="text-fire font-mono text-sm font-bold">JS</span>
            </div>
            <h3 className="font-barlow-condensed font-bold text-xl uppercase tracking-wide mb-2">SDK Available</h3>
            <p className="text-sm text-mist leading-relaxed mb-4">
              Use the official Supabase JavaScript client for simplified API integration.
            </p>
            <code className="text-xs text-spark bg-ink p-2 block">
              npm install @supabase/supabase-js
            </code>
          </div>
        </div>

        {endpoints.map((section, idx) => (
          <div key={idx} className="mb-12">
            <div className="mb-6 pb-3 border-b border-steel">
              <h2 className="font-barlow-condensed font-black text-3xl uppercase tracking-wide">
                {section.category}
              </h2>
            </div>

            <div className="space-y-6">
              {section.items.map((endpoint, endpointIdx) => (
                <div
                  key={endpointIdx}
                  className="bg-charcoal border border-steel p-6 hover:border-fire/30 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`font-mono text-xs font-bold px-3 py-1 ${
                            endpoint.method === 'GET'
                              ? 'bg-green-900/30 text-green-400'
                              : 'bg-blue-900/30 text-blue-400'
                          }`}
                        >
                          {endpoint.method}
                        </span>
                        <code className="text-sm text-bone font-mono">{endpoint.endpoint}</code>
                      </div>
                      <h3 className="font-barlow-condensed font-bold text-xl uppercase tracking-wide text-bone">
                        {endpoint.name}
                      </h3>
                    </div>
                    <button
                      onClick={() => copyToClipboard(endpoint.endpoint, endpoint.name)}
                      className="text-mist hover:text-fire transition-colors p-2"
                      title="Copy endpoint"
                    >
                      {copiedEndpoint === endpoint.name ? (
                        <Check className="w-5 h-5 text-green-400" />
                      ) : (
                        <Copy className="w-5 h-5" />
                      )}
                    </button>
                  </div>

                  <p className="text-sm text-mist mb-4">{endpoint.description}</p>

                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-xs text-ash font-mono uppercase tracking-wider">Auth:</span>
                    <span
                      className={`text-xs font-mono px-2 py-1 ${
                        endpoint.auth === 'Required'
                          ? 'bg-red-900/20 text-red-400'
                          : 'bg-slate-700/30 text-slate-400'
                      }`}
                    >
                      {endpoint.auth}
                    </span>
                  </div>

                  {endpoint.body && (
                    <div>
                      <p className="text-xs text-ash font-mono uppercase tracking-wider mb-2">Request Body:</p>
                      <div className="bg-ink p-4 rounded border border-graphite">
                        <pre className="text-xs text-spark font-mono">
                          {JSON.stringify(endpoint.body, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}

                  {endpoint.params && (
                    <div>
                      <p className="text-xs text-ash font-mono uppercase tracking-wider mb-2">Query Parameters:</p>
                      <div className="bg-ink p-4 rounded border border-graphite">
                        <pre className="text-xs text-spark font-mono">
                          {JSON.stringify(endpoint.params, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-16 p-8 bg-charcoal border-l-4 border-fire">
          <h3 className="font-barlow-condensed font-black text-2xl uppercase tracking-wide mb-4">
            Rate Limits & Best Practices
          </h3>
          <ul className="space-y-3 text-sm text-mist">
            <li className="flex gap-3">
              <span className="text-fire">•</span>
              <span>API requests are rate-limited to 100 requests per minute per API key</span>
            </li>
            <li className="flex gap-3">
              <span className="text-fire">•</span>
              <span>Use webhooks and real-time subscriptions for live data instead of polling</span>
            </li>
            <li className="flex gap-3">
              <span className="text-fire">•</span>
              <span>Cache responses when appropriate to reduce unnecessary API calls</span>
            </li>
            <li className="flex gap-3">
              <span className="text-fire">•</span>
              <span>Always include proper error handling for failed requests</span>
            </li>
            <li className="flex gap-3">
              <span className="text-fire">•</span>
              <span>Keep your API keys secure and never expose them in client-side code</span>
            </li>
          </ul>
        </div>

        <div className="mt-8 p-8 bg-steel/20 border border-steel">
          <h3 className="font-barlow-condensed font-black text-2xl uppercase tracking-wide mb-4">
            Need Help?
          </h3>
          <p className="text-mist mb-4">
            For additional support, examples, and community discussions about the TRIGGERS API:
          </p>
          <div className="flex gap-4 flex-wrap">
            <a
              href="/community-guidelines"
              className="font-mono text-xs tracking-wider uppercase bg-fire text-ink px-6 py-3 hover:bg-ember transition-colors"
            >
              Community Guidelines
            </a>
            <a
              href="/faq"
              className="font-mono text-xs tracking-wider uppercase border border-bone text-bone px-6 py-3 hover:bg-bone hover:text-ink transition-colors"
            >
              View FAQ
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
