import { supabase } from '../lib/supabase';

export interface ConvictionVoteResult {
  quadraticCost: number;
  reputationMultiplier: number;
  delegatedPower: number;
  finalInfluence: number;
  convictionScore: number;
}

interface VotingRpcClient {
  rpc: (name: string, params: Record<string, unknown>) => PromiseLike<{
    data: unknown;
    error: { message?: string } | null;
  }>;
}

export async function persistConvictionVote(
  ideaId: string,
  voteCount: number,
  client: VotingRpcClient = supabase,
): Promise<ConvictionVoteResult> {
  if (!ideaId) throw new Error('Idea is required');
  if (!Number.isInteger(voteCount) || voteCount < 1 || voteCount > 10) {
    throw new Error('Vote count must be between 1 and 10');
  }

  const { data, error } = await client.rpc('cast_conviction_vote', {
    p_idea_id: ideaId,
    p_vote_count: voteCount,
  });
  if (error) throw new Error(error.message || 'Unable to cast this vote');
  if (!data || typeof data !== 'object') throw new Error('The vote was not confirmed by the database');
  return data as ConvictionVoteResult;
}

