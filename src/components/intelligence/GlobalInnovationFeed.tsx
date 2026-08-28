import { useCallback, useEffect, useState } from 'react';
import { Flame, TrendingUp } from 'lucide-react';
import { supabase, type Database } from '../../lib/supabase';
import { VoteButtons } from '../shared/VoteButtons';
import { MomentumBadge } from '../shared/MomentumBadge';

type Idea = Database['public']['Tables']['ideas']['Row'];

export function GlobalInnovationFeed() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [filter, setFilter] = useState<'all' | 'trending' | 'triggered'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIdeas = useCallback(async () => {
    setLoading(true);
    setError(null);

    let query = supabase
      .from('ideas')
      .select('*')
      .in('status', ['submitted', 'triggered', 'active_trigger']);

    if (filter === 'triggered') {
      query = query.in('status', ['triggered', 'active_trigger']);
    } else if (filter === 'trending') {
      query = query.gte('momentum_score', 10);
    }

    const { data, error: queryError } = await query
      .order('momentum_score', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50);

    if (queryError) {
      setError(queryError.message);
      setIdeas([]);
    } else {
      setIdeas(data || []);
    }
    setLoading(false);
  }, [filter]);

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

      {error && <div role="alert" className="border border-fire bg-fire/10 p-4 text-ember">{error}</div>}
      {loading ? (
        <p className="text-mist">Loading community ideas…</p>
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
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
