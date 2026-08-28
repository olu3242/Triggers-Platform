import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Proposal {
  id: string;
  title: string;
  description: string;
  proposal_type: string;
  idea_id: string | null;
  created_by: string;
  status: string;
  voting_ends_at: string;
  metadata: any;
  created_at: string;
  updated_at: string;
}

interface Vote {
  id: string;
  proposal_id: string;
  user_id: string;
  vote: string;
  voting_power: number;
  comment: string | null;
  created_at: string;
}

interface VoteCounts {
  approve: number;
  reject: number;
  abstain: number;
  total: number;
}

export function useGovernance() {
  const { user } = useAuth();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [myVotes, setMyVotes] = useState<Vote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProposals();
    if (user) {
      loadMyVotes();
    }
  }, [user]);

  async function loadProposals() {
    try {
      const { data, error } = await supabase
        .from('governance_proposals')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProposals(data || []);
    } catch (error) {
      console.error('Error loading proposals:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadMyVotes() {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('governance_votes')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setMyVotes(data || []);
    } catch (error) {
      console.error('Error loading my votes:', error);
    }
  }

  async function createProposal(
    title: string,
    description: string,
    proposalType: string,
    ideaId: string | null,
    votingDuration: number
  ) {
    if (!user) throw new Error('Must be logged in to create proposals');

    const votingEndsAt = new Date();
    votingEndsAt.setDate(votingEndsAt.getDate() + votingDuration);

    const { data, error } = await supabase
      .from('governance_proposals')
      .insert({
        title,
        description,
        proposal_type: proposalType,
        idea_id: ideaId,
        created_by: user.id,
        voting_ends_at: votingEndsAt.toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    await loadProposals();
    return data;
  }

  async function castVote(proposalId: string, vote: string, comment?: string) {
    if (!user) throw new Error('Must be logged in to vote');

    const { data, error } = await supabase
      .from('governance_votes')
      .insert({
        proposal_id: proposalId,
        user_id: user.id,
        vote,
        voting_power: 1,
        comment: comment || null,
      })
      .select()
      .single();

    if (error) throw error;

    await loadMyVotes();
    return data;
  }

  async function updateVote(proposalId: string, vote: string, comment?: string) {
    if (!user) throw new Error('Must be logged in to update vote');

    const { data, error } = await supabase
      .from('governance_votes')
      .update({
        vote,
        comment: comment || null,
      })
      .eq('proposal_id', proposalId)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) throw error;

    await loadMyVotes();
    return data;
  }

  async function getVoteCounts(proposalId: string): Promise<VoteCounts> {
    const { data, error } = await supabase
      .from('governance_votes')
      .select('vote, voting_power')
      .eq('proposal_id', proposalId);

    if (error) throw error;

    const counts = {
      approve: 0,
      reject: 0,
      abstain: 0,
      total: 0,
    };

    data?.forEach((vote) => {
      counts.total += vote.voting_power;
      if (vote.vote === 'approve') counts.approve += vote.voting_power;
      else if (vote.vote === 'reject') counts.reject += vote.voting_power;
      else if (vote.vote === 'abstain') counts.abstain += vote.voting_power;
    });

    return counts;
  }

  function hasVoted(proposalId: string): boolean {
    return myVotes.some((vote) => vote.proposal_id === proposalId);
  }

  function getMyVote(proposalId: string): Vote | undefined {
    return myVotes.find((vote) => vote.proposal_id === proposalId);
  }

  return {
    proposals,
    myVotes,
    loading,
    createProposal,
    castVote,
    updateVote,
    getVoteCounts,
    hasVoted,
    getMyVote,
  };
}
