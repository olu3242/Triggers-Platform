import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle, Compass, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface NextAction {
  id: string;
  title: string;
  reason: string;
  action_url: string | null;
  priority: number;
  created_at: string;
}

export function NextBestActions() {
  const { user } = useAuth();
  const [actions, setActions] = useState<NextAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('next_best_actions')
      .select('id,title,reason,action_url,priority,created_at')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('priority', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(5);
    if (queryError) {
      setError('Recommendations are temporarily unavailable.');
      console.error('Next-best-action query failed', { code: queryError.code, message: queryError.message });
    } else {
      setActions(data || []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadActions();
  }, [loadActions]);

  const setStatus = async (id: string, status: 'completed' | 'dismissed') => {
    const { error: updateError } = await supabase
      .from('next_best_actions')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (updateError) {
      setError('That recommendation could not be updated. Please retry.');
      return;
    }
    setActions((current) => current.filter((action) => action.id !== id));
  };

  return (
    <section className="border border-steel bg-charcoal p-5" aria-labelledby="next-best-actions-title">
      <div className="mb-4 flex items-center gap-2">
        <Compass className="h-5 w-5 text-fire" />
        <h2 id="next-best-actions-title" className="font-barlow-condensed text-lg font-bold uppercase text-bone">
          Recommended Next Actions
        </h2>
      </div>
      {loading ? (
        <p className="text-sm text-mist">Loading recommendations…</p>
      ) : error ? (
        <div role="alert" className="text-sm text-ember">
          {error}{' '}
          <button type="button" className="underline" onClick={() => void loadActions()}>Retry</button>
        </div>
      ) : actions.length === 0 ? (
        <p className="text-sm text-mist">Your next useful action will appear here after meaningful platform activity.</p>
      ) : (
        <div className="space-y-3">
          {actions.map((action) => (
            <article key={action.id} className="border border-graphite bg-steel/30 p-3">
              <h3 className="font-semibold text-bone">{action.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-mist">{action.reason}</p>
              <div className="mt-3 flex items-center gap-2">
                {action.action_url ? (
                  <a href={action.action_url} className="inline-flex items-center gap-1 text-xs font-bold uppercase text-fire">
                    Open <ArrowRight className="h-3 w-3" />
                  </a>
                ) : null}
                <button type="button" onClick={() => void setStatus(action.id, 'completed')} aria-label="Mark recommendation complete" className="text-green-400">
                  <CheckCircle className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => void setStatus(action.id, 'dismissed')} aria-label="Dismiss recommendation" className="text-dim">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
