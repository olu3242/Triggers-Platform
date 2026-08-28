import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/supabase';

type Invite = Database['public']['Tables']['invites']['Row'];

export function useInvites() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadInvites();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        loadInvites();
      } else if (event === 'SIGNED_OUT') {
        setInvites([]);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function loadInvites() {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setInvites([]);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('invites')
        .select('*')
        .eq('sender_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setInvites(data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load invites');
    } finally {
      setLoading(false);
    }
  }

  async function sendInvite(triggerId: string, recipientEmail: string) {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be logged in to send invites');
    }

    const { error: insertError } = await supabase
      .from('invites')
      .insert([
        {
          trigger_id: triggerId,
          sender_id: user.id,
          recipient_email: recipientEmail,
          status: 'pending',
        },
      ]);

    if (insertError) throw insertError;

    loadInvites();
  }

  async function updateInviteStatus(inviteId: string, status: string) {
    const { error: updateError } = await supabase
      .from('invites')
      .update({ status })
      .eq('id', inviteId);

    if (updateError) throw updateError;

    loadInvites();
  }

  const pendingInvites = invites.filter((i) => i.status === 'pending').length;
  const acceptedInvites = invites.filter((i) => i.status === 'accepted').length;

  return {
    invites,
    loading,
    error,
    pendingInvites,
    acceptedInvites,
    sendInvite,
    updateInviteStatus,
    refresh: loadInvites,
  };
}
