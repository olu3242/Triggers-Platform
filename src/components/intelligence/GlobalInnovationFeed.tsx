import { useCallback, useEffect, useState } from 'react';
import { Flame, TrendingUp } from 'lucide-react';
import { supabase, type Database } from '../../lib/supabase';
import { VoteButtons } from '../shared/VoteButtons';
import { MomentumBadge } from '../shared/MomentumBadge';
import { IdeaDetailsModal } from '../Dashboard/IdeaDetailsModal';

type Idea = Database['public']['Tables']['ideas']['Row'];
export type CommunityFilter = 'all' | 'trending' | 'triggered';
export type CommunityIdeaLoader = (filter: CommunityFilter) => Promise<Idea[]>;

export async function loadCommunityIdeas(filter: CommunityFilter): Promise<Idea[]> {
  let query = supabase
    .from('ideas')
    .select('*')
    .in('status', ['submitted', 'triggered', 'active_trigger']);

  if (filter === 'triggered') {
    query = query.in('status', ['triggered', 'active_trigger']);
  } else if (filter === 'trending') {
    query = query.gte('momentum_score', 10);
  }

  const { data, error } = await query
    .order('momentum_score', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return data || [];
}

interface GlobalInnovationFeedProps {
  loadIdeas?: CommunityIdeaLoader;
}

export function GlobalInnovationFeed({ loadIdeas = loadCommunityIdeas }: GlobalInnovationFeedProps) {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [filter, setFilter] = useState<CommunityFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);

  const fetchIdeas = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setIdeas(await loadIdeas(filter));
    } catch (queryError) {
      const message = queryError instanceof Error
        ? queryError.message
        : typeof queryError === 'object' && queryError && 'message' in queryError
          ? String(queryError.message)
          : 'The data service returned an unexpected error.';
      console.error('Community ideas query failed', { filter, error: queryError });
      setError(message);
      setIdeas([]);
    } finally {
      setLoading(false);
    }
  }, [filter, loadIdeas]);

  useEffect(() => {
    void fetchIdeas();
  }, [fetchIdeas]);

  return (
    <section className="space-y-6" aria-labelledby="community-ideas-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="community-ideas-title" className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
            Community Ideas
          </h1>
          <p className="text-mist mt-1">Discover and validate ideas submitted by other builders.</p>
        </div>
        <div className="flex gap-2" aria-label="Idea filters">
          {(['all', 'trending', 'triggered'] as const).map((value) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`px-4 py-2 text-sm font-medium capitalize ${
                filter === value ? 'bg-fire text-ink' : 'bg-steel text-mist hover:text-bone'
              }`}
            >
              {value === 'trending' && <TrendingUp className="inline h-4 w-4 mr-1" />}
              {value === 'triggered' && <Flame className="inline h-4 w-4 mr-1" />}
              {value}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-mist">Loading community ideas…</p>
      ) : error ? (
        <div role="alert" className="border border-fire bg-fire/10 p-4 text-ember">
          <p>Community ideas could not be loaded. {error}</p>
          <button type="button" onClick={() => void fetchIdeas()} className="mt-3 border border-fire px-3 py-2 text-sm font-bold uppercase">
            Retry
          </button>
        </div>
      ) : ideas.length === 0 ? (
        <p className="border border-steel bg-charcoal p-8 text-center text-mist">No ideas match this filter yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ideas.map((idea) => (
            <article key={idea.id} className="border border-steel bg-charcoal p-6">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-fire">{idea.category || 'idea'}</p>
                  <h2 className="text-xl font-barlow-condensed font-bold text-bone">{idea.title}</h2>
                </div>
                <MomentumBadge
                  upward={idea.upward_triggers || 0}
                  tryAgain={idea.try_again_triggers || 0}
                  momentum={idea.momentum_score || 0}
                  size="sm"
                  showDetails={false}
                />
              </div>
              <p className="mb-4 text-sm text-mist">{idea.description}</p>
              {idea.impact_summary && <p className="mb-4 text-sm text-dim">AI impact: {idea.impact_summary}</p>}
              <VoteButtons ideaId={idea.id} onVoteSuccess={fetchIdeas} />
              <button
                type="button"
                onClick={() => setSelectedIdea(idea)}
                className="mt-4 border border-steel px-4 py-2 text-sm font-bold uppercase text-mist hover:text-bone"
              >
                Voting details
              </button>
            </article>
          ))}
        </div>
      )}
      {selectedIdea && <IdeaDetailsModal idea={selectedIdea} onClose={() => setSelectedIdea(null)} />}
    </section>
  );
}
