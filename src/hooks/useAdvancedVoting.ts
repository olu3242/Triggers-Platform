import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useVoteCredits } from './useVoteCredits';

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
  const { credits, spendCredits } = useVoteCredits();
  const [loading, setLoading] = useState(false);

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

    try {
      const voteResult = await calculateVoteInfluence(voteCount, user.id, ideaId);

      if (credits.balance < voteResult.quadraticCost) {
        return { success: false, error: 'Insufficient credits' };
      }

      const spendResult = await spendCredits(
        voteResult.quadraticCost,
        ideaId,
        `Voted ${voteCount} times (${voteResult.finalInfluence.toFixed(1)} influence)`
      );

      if (!spendResult.success) {
        return spendResult;
      }

      const { data: existingVote } = await supabase
        .from('idea_votes')
        .select('*')
        .eq('idea_id', ideaId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingVote) {
        const { error: updateError } = await supabase
          .from('idea_votes')
          .update({
            vote_count: existingVote.vote_count + voteCount,
            quadratic_cost: existingVote.quadratic_cost + voteResult.quadraticCost,
            reputation_multiplier: voteResult.reputationMultiplier,
            delegated_power: voteResult.delegatedPower,
            final_influence: existingVote.final_influence + voteResult.finalInfluence
          })
          .eq('id', existingVote.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('idea_votes')
          .insert({
            idea_id: ideaId,
            user_id: user.id,
            vote_count: voteCount,
            quadratic_cost: voteResult.quadraticCost,
            reputation_multiplier: voteResult.reputationMultiplier,
            delegated_power: voteResult.delegatedPower,
            final_influence: voteResult.finalInfluence
          });

        if (insertError) throw insertError;
      }

      await updateConvictionScore(ideaId, voteResult.finalInfluence);

      return { success: true, voteResult };
    } catch (error) {
      console.error('Error casting vote:', error);
      return { success: false, error };
    } finally {
      setLoading(false);
    }
  };

  const updateConvictionScore = async (ideaId: string, influence: number) => {
    try {
      const { data: conviction } = await supabase
        .from('idea_conviction')
        .select('*')
        .eq('idea_id', ideaId)
        .maybeSingle();

      const newScore = (conviction?.conviction_score || 0) + influence;
      const threshold = conviction?.double_trigger_threshold || 2000;

      if (conviction) {
        const { error } = await supabase
          .from('idea_conviction')
          .update({
            conviction_score: newScore,
            trend: newScore > conviction.conviction_score ? 'rising' : 'stable',
            is_double_triggered: newScore >= threshold,
            double_trigger_at: newScore >= threshold && !conviction.is_double_triggered
              ? new Date().toISOString()
              : conviction.double_trigger_at
          })
          .eq('id', conviction.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('idea_conviction')
          .insert({
            idea_id: ideaId,
            conviction_score: newScore,
            is_double_triggered: newScore >= threshold,
            double_trigger_at: newScore >= threshold ? new Date().toISOString() : null
          });

        if (error) throw error;
      }

      const { error: ideaError } = await supabase
        .from('ideas')
        .update({
          conviction_score: newScore,
          is_double_triggered: newScore >= threshold,
          double_trigger_at: newScore >= threshold ? new Date().toISOString() : null
        })
        .eq('id', ideaId);

      if (ideaError) throw ideaError;

      if (newScore >= threshold && !conviction?.is_double_triggered) {
        await schedulePrimeTime(ideaId);
      }
    } catch (error) {
      console.error('Error updating conviction:', error);
    }
  };

  const schedulePrimeTime = async (ideaId: string) => {
    try {
      const scheduledAt = new Date();
      scheduledAt.setHours(scheduledAt.getHours() + 1);

      const { error } = await supabase
        .from('prime_time_events')
        .insert({
          idea_id: ideaId,
          scheduled_at: scheduledAt.toISOString(),
          status: 'scheduled'
        });

      if (error) throw error;

      const { error: ideaError } = await supabase
        .from('ideas')
        .update({ prime_time_status: 'scheduled' })
        .eq('id', ideaId);

      if (ideaError) throw ideaError;
    } catch (error) {
      console.error('Error scheduling prime time:', error);
    }
  };

  return {
    loading,
    calculateQuadraticCost,
    calculateVoteInfluence,
    castVote
  };
}
