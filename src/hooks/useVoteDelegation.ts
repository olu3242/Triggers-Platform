import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface VoteDelegation {
  id: string;
  delegator_id: string;
  delegate_id: string;
  category: string | null;
  is_active: boolean;
  created_at: string;
  revoked_at: string | null;
}

export interface DelegationWithUser extends VoteDelegation {
  delegator?: {
    id: string;
    email: string;
    full_name: string;
  };
  delegate?: {
    id: string;
    email: string;
    full_name: string;
  };
}

export function useVoteDelegation() {
  const { user } = useAuth();
  const [myDelegations, setMyDelegations] = useState<DelegationWithUser[]>([]);
  const [delegationsToMe, setDelegationsToMe] = useState<DelegationWithUser[]>([]);
  const [totalDelegatedPower, setTotalDelegatedPower] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchMyDelegations = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('vote_delegations')
        .select(`
          *,
          delegate:delegate_id (
            id,
            email,
            full_name
          )
        `)
        .eq('delegator_id', user.id)
        .eq('is_active', true);

      if (error) throw error;
      setMyDelegations(data || []);
    } catch (error) {
      console.error('Error fetching delegations:', error);
    }
  };

  const fetchDelegationsToMe = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('vote_delegations')
        .select(`
          *,
          delegator:delegator_id (
            id,
            email,
            full_name
          )
        `)
        .eq('delegate_id', user.id)
        .eq('is_active', true);

      if (error) throw error;
      setDelegationsToMe(data || []);
      setTotalDelegatedPower(data?.length || 0);
    } catch (error) {
      console.error('Error fetching delegations to me:', error);
    } finally {
      setLoading(false);
    }
  };

  const createDelegation = async (delegateId: string, category?: string) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    if (delegateId === user.id) {
      return { success: false, error: 'Cannot delegate to yourself' };
    }

    try {
      const { error } = await supabase
        .from('vote_delegations')
        .insert({
          delegator_id: user.id,
          delegate_id: delegateId,
          category: category || null,
          is_active: true
        });

      if (error) {
        if (error.code === '23505') {
          return { success: false, error: 'Delegation already exists' };
        }
        throw error;
      }

      await fetchMyDelegations();
      return { success: true };
    } catch (error) {
      console.error('Error creating delegation:', error);
      return { success: false, error };
    }
  };

  const revokeDelegation = async (delegationId: string) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    try {
      const { error } = await supabase
        .from('vote_delegations')
        .update({
          is_active: false,
          revoked_at: new Date().toISOString()
        })
        .eq('id', delegationId)
        .eq('delegator_id', user.id);

      if (error) throw error;

      await fetchMyDelegations();
      return { success: true };
    } catch (error) {
      console.error('Error revoking delegation:', error);
      return { success: false, error };
    }
  };

  useEffect(() => {
    if (user) {
      fetchMyDelegations();
      fetchDelegationsToMe();
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('delegation_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vote_delegations',
          filter: `delegator_id=eq.${user.id}`
        },
        () => {
          fetchMyDelegations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vote_delegations',
          filter: `delegate_id=eq.${user.id}`
        },
        () => {
          fetchDelegationsToMe();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return {
    myDelegations,
    delegationsToMe,
    totalDelegatedPower,
    loading,
    createDelegation,
    revokeDelegation,
    refetch: () => {
      fetchMyDelegations();
      fetchDelegationsToMe();
    }
  };
}
