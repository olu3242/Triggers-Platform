import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/supabase';

type Idea = Database['public']['Tables']['ideas']['Row'];

export function useIdeas() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadIdeas();

    const channel = supabase
      .channel('ideas-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ideas',
        },
        () => {
          loadIdeas();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadIdeas() {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('ideas')
        .select('*')
        .order('votes', { ascending: false });

      if (fetchError) throw fetchError;

      setIdeas(data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load ideas');
    } finally {
      setLoading(false);
    }
  }

  async function submitIdea(title: string, description: string, category: string) {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be logged in to submit an idea');
    }

    const { data, error: submitError } = await supabase
      .from('ideas')
      .insert([
        {
          title,
          description,
          category,
          submitted_by: user.id,
        },
      ])
      .select()
      .single();

    if (submitError) throw submitError;

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    await fetch(`${supabaseUrl}/functions/v1/score-idea`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify({
        title,
        description,
        category,
      }),
    }).then(async (res) => {
      const scoreData = await res.json();

      if (data) {
        await supabase
          .from('ideas')
          .update({
            impact_score: scoreData.impact_score,
            impact_summary: scoreData.impact_summary,
          })
          .eq('id', data.id);
      }
    }).catch((err) => {
      console.error('Failed to score idea:', err);
    });

    return data;
  }

  async function voteIdea(ideaId: string) {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be logged in to vote');
    }

    const { error: voteError } = await supabase
      .from('votes')
      .insert([
        {
          idea_id: ideaId,
          user_id: user.id,
        },
      ]);

    if (voteError) throw voteError;
  }

  async function unvoteIdea(ideaId: string) {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be logged in');
    }

    const { error: deleteError } = await supabase
      .from('votes')
      .delete()
      .eq('idea_id', ideaId)
      .eq('user_id', user.id);

    if (deleteError) throw deleteError;
  }

  return {
    ideas,
    loading,
    error,
    submitIdea,
    voteIdea,
    unvoteIdea,
    refresh: loadIdeas,
  };
}
