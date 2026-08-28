import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/supabase';

type InnovationTrigger = Database['public']['Tables']['innovation_triggers']['Row'];

export function useTriggers() {
  const [triggers, setTriggers] = useState<InnovationTrigger[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTriggers();

    const channel = supabase
      .channel('triggers-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'innovation_triggers',
        },
        (payload) => {
          setTriggers((prev) => [payload.new as InnovationTrigger, ...prev]);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'innovation_triggers',
        },
        () => {
          loadTriggers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadTriggers() {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('innovation_triggers')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setTriggers(data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load triggers');
    } finally {
      setLoading(false);
    }
  }

  async function joinSquad(triggerId: string, role: string) {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be logged in to join a squad');
    }

    const { error: joinError } = await supabase
      .from('squads')
      .insert([
        {
          trigger_id: triggerId,
          user_id: user.id,
          role,
        },
      ]);

    if (joinError) throw joinError;
  }

  return {
    triggers,
    loading,
    error,
    joinSquad,
    refresh: loadTriggers,
  };
}
