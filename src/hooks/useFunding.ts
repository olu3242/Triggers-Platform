import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface FundingIdea {
  id: string;
  title: string;
  description: string;
  category: string;
  impact_score: number | null;
  funding_goal: number;
  funding_raised: number;
  funding_currency: string;
  funding_deadline: string | null;
  is_seeking_funding: boolean;
  status: string;
  submitted_by: string;
  created_at: string;
}

interface Investment {
  id: string;
  idea_id: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  idea?: {
    title: string;
  };
}

export function useFunding() {
  const { user } = useAuth();
  const [fundingIdeas, setFundingIdeas] = useState<FundingIdea[]>([]);
  const [myInvestments, setMyInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFundingIdeas();
    if (user) {
      loadMyInvestments();
    }
  }, [user]);

  async function loadFundingIdeas() {
    try {
      const { data, error } = await supabase
        .from('ideas')
        .select('*')
        .eq('is_seeking_funding', true)
        .order('impact_score', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFundingIdeas(data || []);
    } catch (error) {
      console.error('Error loading funding ideas:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadMyInvestments() {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('investments')
        .select(`
          *,
          idea:ideas(title)
        `)
        .eq('investor_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMyInvestments(data || []);
    } catch (error) {
      console.error('Error loading investments:', error);
    }
  }

  async function createInvestment(ideaId: string, amount: number) {
    if (!user) throw new Error('Must be logged in to invest');

    const { data, error } = await supabase
      .from('investments')
      .insert({
        idea_id: ideaId,
        investor_id: user.id,
        amount,
        currency: 'USD',
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw error;

    await loadFundingIdeas();
    await loadMyInvestments();

    return data;
  }

  async function completeInvestment(investmentId: string, transactionId: string) {
    const { error } = await supabase
      .from('investments')
      .update({
        status: 'completed',
        transaction_id: transactionId,
      })
      .eq('id', investmentId);

    if (error) throw error;

    await loadFundingIdeas();
    await loadMyInvestments();
  }

  function calculateProgress(raised: number, goal: number): number {
    if (goal === 0) return 0;
    return Math.min((raised / goal) * 100, 100);
  }

  return {
    fundingIdeas,
    myInvestments,
    loading,
    createInvestment,
    completeInvestment,
    calculateProgress,
  };
}
