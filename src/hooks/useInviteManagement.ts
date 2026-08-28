import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface SquadInvite {
  id: string;
  trigger_id: string;
  user_id: string;
  role_name: string;
  status: string;
  invited_by: string;
  message?: string;
  created_at: string;
  responded_at?: string;
  innovation_triggers?: {
    id: string;
    title: string;
    description: string;
    stage: string;
  };
}

export function useInviteManagement(userId: string | null) {
  const [invites, setInvites] = useState<SquadInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInvites = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('squad_invites')
        .select(`
          *,
          innovation_triggers (
            id,
            title,
            description,
            stage
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setInvites(data || []);
    } catch (err) {
      console.error('Error loading invites:', err);
      setError(err instanceof Error ? err.message : 'Failed to load invites');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvites();

    if (!userId) return;

    const channel = supabase
      .channel('squad-invites-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'squad_invites',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          loadInvites();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return {
    invites,
    loading,
    error,
    refresh: loadInvites,
  };
}
