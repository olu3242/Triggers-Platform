import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface VoteCredits {
  id: string;
  user_id: string;
  balance: number;
  total_earned: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface CreditTransaction {
  id: string;
  user_id: string;
  amount: number;
  transaction_type: string;
  description: string;
  idea_id?: string;
  created_at: string;
}

export function useVoteCredits() {
  const { user } = useAuth();
  const [credits, setCredits] = useState<VoteCredits | null>(null);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCredits = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('vote_credits')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        const { data: newCredits, error: insertError } = await supabase
          .from('vote_credits')
          .insert({ user_id: user.id, balance: 100, total_earned: 100 })
          .select()
          .single();

        if (insertError) throw insertError;
        setCredits(newCredits);
      } else {
        setCredits(data);
      }
    } catch (error) {
      console.error('Error fetching credits:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const purchaseCredits = async (amount: number, price: number) => {
    if (!user || !credits) return { success: false, error: 'Not authenticated' };

    try {
      const newBalance = credits.balance + amount;
      const newTotalEarned = credits.total_earned + amount;

      const { error: updateError } = await supabase
        .from('vote_credits')
        .update({
          balance: newBalance,
          total_earned: newTotalEarned
        })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      const { error: transactionError } = await supabase
        .from('credit_transactions')
        .insert({
          user_id: user.id,
          amount,
          transaction_type: 'purchase',
          description: `Purchased ${amount} credits for $${price}`
        });

      if (transactionError) throw transactionError;

      await fetchCredits();
      await fetchTransactions();

      return { success: true };
    } catch (error) {
      console.error('Error purchasing credits:', error);
      return { success: false, error };
    }
  };

  const spendCredits = async (amount: number, ideaId: string, description: string) => {
    if (!user || !credits) return { success: false, error: 'Not authenticated' };

    if (credits.balance < amount) {
      return { success: false, error: 'Insufficient credits' };
    }

    try {
      const newBalance = credits.balance - amount;
      const newTotalSpent = credits.total_spent + amount;

      const { error: updateError } = await supabase
        .from('vote_credits')
        .update({
          balance: newBalance,
          total_spent: newTotalSpent
        })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      const { error: transactionError } = await supabase
        .from('credit_transactions')
        .insert({
          user_id: user.id,
          amount: -amount,
          transaction_type: 'vote',
          description,
          idea_id: ideaId
        });

      if (transactionError) throw transactionError;

      await fetchCredits();
      await fetchTransactions();

      return { success: true };
    } catch (error) {
      console.error('Error spending credits:', error);
      return { success: false, error };
    }
  };

  useEffect(() => {
    if (user) {
      fetchCredits();
      fetchTransactions();
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('vote_credits_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vote_credits',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          fetchCredits();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return {
    credits,
    transactions,
    loading,
    purchaseCredits,
    spendCredits,
    refetch: fetchCredits
  };
}
