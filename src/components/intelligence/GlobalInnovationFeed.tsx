import { useState, useEffect } from 'react';
import { Flame, Sparkles, TrendingUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { TriggerIndicator } from '../voting/TriggerIndicator';
import { ConvictionMeter } from '../voting/ConvictionMeter';

export function GlobalInnovationFeed() {
  const [ideas, setIdeas] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'trending' | 'triggered'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIdeas();
  }, [filter]);

  const fetchIdeas = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('ideas')
        .select(`
          *,
          sector:innovation_sectors(name, icon),
          conviction:idea_conviction(conviction_score, is_double_triggered)
        `);

      if (filter === 'triggered') {
        query = query.eq('is_double_triggered', true);
      } else if (filter === 'trending') {
        query = query
          .gte('conviction_score', 1000)
          .eq('is_double_triggered', false);
      }

      query = query.order('conviction_score', { ascending: false }).limit(20);

      const { data, error } = await query;
      if (error) throw error;
      setIdeas(data || []);
    } catch (error) {
      console.error('Error fetching ideas:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-100">
          Global Innovation Feed
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            All Ideas
          </button>
          <button
            onClick={() => setFilter('trending')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
              filter === 'trending'
                ? 'bg-orange-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Trending
          </button>
          <button
            onClick={() => setFilter('triggered')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
              filter === 'triggered'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="w-4 h-4" />
            Double Trigger
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-slate-800 rounded-xl p-6 animate-pulse">
              <div className="h-6 bg-slate-700 rounded w-2/3 mb-4"></div>
              <div className="h-4 bg-slate-700 rounded w-full mb-2"></div>
              <div className="h-4 bg-slate-700 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4">
          {ideas.map((idea) => (
            <div
              key={idea.id}
              className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-indigo-500
                       transition-all hover:shadow-lg hover:shadow-indigo-500/10"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <TriggerIndicator
                      isTriggered={idea.is_double_triggered}
                      size="sm"
                      showLabel={false}
                    />
                    <h3 className="text-lg font-semibold text-slate-100">
                      {idea.title}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-400 line-clamp-2 mb-3">
                    {idea.description}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    {idea.sector && (
                      <span className="flex items-center gap-1">
                        <span>{idea.sector.icon}</span>
                        <span>{idea.sector.name}</span>
                      </span>
                    )}
                    {idea.is_double_triggered && (
                      <span className="flex items-center gap-1 text-indigo-400">
                        <Sparkles className="w-3 h-3" />
                        Prime Time
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <ConvictionMeter ideaId={idea.id} showDetails={true} />
            </div>
          ))}

          {ideas.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              No ideas found for this filter
            </div>
          )}
        </div>
      )}
    </div>
  );
}
