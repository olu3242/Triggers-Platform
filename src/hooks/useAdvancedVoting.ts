import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useVoteCredits } from './useVoteCredits';
import { persistConvictionVote } from '../services/convictionVoting';

export interface VoteParams {
  ideaId: string;
  voteCount: number;
}

export interface VoteResult {
  quadraticCost: number;
  reputationMultiplier: number;
  delegatedPower: number;
  finalInfluence: number;
}

export function useAdvancedVoting() {
  const { user } = useAuth();
  const { credits, refetch: refetchCredits } = useVoteCredits();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculateQuadraticCost = (votes: number): number => {
    return votes * votes;
  };

  const getReputationMultiplier = async (userId: string): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('reputation')
        .eq('id', userId)
        .single();

      if (error) throw error;

      const reputation = data?.reputation || 0;

      if (reputation >= 1000) return 2.0;
      if (reputation >= 500) return 1.5;
      if (reputation >= 100) return 1.2;
      return 1.0;
    } catch (error) {
      console.error('Error getting reputation:', error);
      return 1.0;
    }
  };

  const getDelegatedPower = async (userId: string, ideaId: string): Promise<number> => {
    try {
      const { data: idea } = await supabase
        .from('ideas')
        .select('category')
        .eq('id', ideaId)
        .single();

      const { data: delegations, error } = await supabase
        .from('vote_delegations')
        .select('*')
        .eq('delegate_id', userId)
        .eq('is_active', true);

      if (error) throw error;

      const relevantDelegations = delegations?.filter(
        d => !d.category || d.category === idea?.category
      ) || [];

      return relevantDelegations.length;
    } catch (error) {
      console.error('Error getting delegated power:', error);
      return 0;
    }
  };

  const calculateVoteInfluence = async (
    voteCount: number,
    userId: string,
    ideaId: string
  ): Promise<VoteResult> => {
    const quadraticCost = calculateQuadraticCost(voteCount);
    const reputationMultiplier = await getReputationMultiplier(userId);
    const delegatedPower = await getDelegatedPower(userId, ideaId);

    const baseInfluence = voteCount * reputationMultiplier;
    const finalInfluence = baseInfluence + delegatedPower;

    return {
      quadraticCost,
      reputationMultiplier,
      delegatedPower,
      finalInfluence
    };
  };

  const castVote = async ({ ideaId, voteCount }: VoteParams) => {
    if (!user) return { success: false, error: 'Not authenticated' };
    if (!credits) return { success: false, error: 'Credits not loaded' };

    setLoading(true);
    setError(null);

    try {
      const quadraticCost = calculateQuadraticCost(voteCount);
      if (credits.balance < quadraticCost) {
        return { success: false, error: 'Insufficient credits' };
      }

      const voteResult = await persistConvictionVote(ideaId, voteCount);
      await refetchCredits();
      return { success: true, voteResult };
    } catch (error) {
      console.error('Error casting vote:', error);
      const message = error instanceof Error
        ? error.message
        : typeof error === 'object' && error && 'message' in error
          ? String(error.message)
          : 'Unable to cast this vote. Please try again.';
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    calculateQuadraticCost,
    calculateVoteInfluence,
    castVote
  };
}
