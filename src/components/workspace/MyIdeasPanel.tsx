import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Lightbulb, TrendingUp, AlertCircle } from 'lucide-react';

interface Idea {
  id: string;
  title: string;
  description: string;
  stage: string;
  momentum_score: number;
  created_at: string;
}

export function MyIdeasPanel() {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchIdeas = async () => {
      const { data } = await supabase
        .from('triggers')
        .select('id, title, description, stage, momentum_score, created_at')
        .eq('created_by', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      setIdeas(data || []);
      setLoading(false);
    };

    fetchIdeas();
  }, [user]);

  if (loading) {
    return (
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <p className="text-slate-400">Loading your ideas...</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-yellow-400" />
          My Ideas
        </h2>
        <span className="text-sm text-slate-400">{ideas.length} total</span>
      </div>

      <div className="space-y-3">
        {ideas.length === 0 ? (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No ideas yet. Submit your first idea to get started!</p>
          </div>
        ) : (
          ideas.map((idea) => (
            <div
              key={idea.id}
              className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-white">{idea.title}</h3>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  idea.stage === 'idea' ? 'bg-slate-600 text-slate-200' :
                  idea.stage === 'validation' ? 'bg-blue-500/20 text-blue-300' :
                  idea.stage === 'pilot' ? 'bg-green-500/20 text-green-300' :
                  'bg-purple-500/20 text-purple-300'
                }`}>
                  {idea.stage}
                </span>
              </div>
              <p className="text-sm text-slate-400 line-clamp-2 mb-3">{idea.description}</p>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  Momentum: {idea.momentum_score || 0}
                </div>
                <span>{new Date(idea.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
