import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface Milestone {
  id: string;
  trigger_id: string;
  title: string;
  description?: string;
  status: string;
  stage_name?: string;
  task_generation_status: string;
  completed_at?: string;
  created_at: string;
}

export function useMilestones(triggerId: string | null) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMilestones = async () => {
    if (!triggerId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('milestones')
        .select('*')
        .eq('trigger_id', triggerId)
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;

      setMilestones(data || []);
    } catch (err) {
      console.error('Error loading milestones:', err);
      setError(err instanceof Error ? err.message : 'Failed to load milestones');
    } finally {
      setLoading(false);
    }
  };

  const completeMilestone = async (milestoneId: string, userId: string) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handle-milestone-completion`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            milestone_id: milestoneId,
            triggered_by: userId,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to complete milestone');
      }

      await loadMilestones();
    } catch (err) {
      console.error('Error completing milestone:', err);
      throw err;
    }
  };

  useEffect(() => {
    loadMilestones();

    if (!triggerId) return;

    const channel = supabase
      .channel('milestones-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'milestones',
          filter: `trigger_id=eq.${triggerId}`,
        },
        () => {
          loadMilestones();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [triggerId]);

  const openMilestones = milestones.filter((m) => m.status === 'open');
  const completedMilestones = milestones.filter((m) => m.status === 'complete');

  return {
    milestones,
    openMilestones,
    completedMilestones,
    loading,
    error,
    completeMilestone,
    refresh: loadMilestones,
  };
}
