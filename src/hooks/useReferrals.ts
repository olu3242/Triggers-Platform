import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { publicUrl } from '../lib/domains';
import type { Database } from '../lib/supabase';

type Referral = Database['public']['Tables']['referrals']['Row'];

export function useReferrals() {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [referralLink, setReferralLink] = useState<string>('');

  useEffect(() => {
    loadReferrals();
    generateReferralLink();
  }, []);

  async function loadReferrals() {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setReferrals([]);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('referrals')
        .select('*')
        .eq('referrer_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setReferrals(data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load referrals');
    } finally {
      setLoading(false);
    }
  }

  async function generateReferralLink() {
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      setReferralLink(publicUrl(`/join?ref=${encodeURIComponent(user.id)}`));
    }
  }

  async function createReferral(referredUserId: string) {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be logged in');
    }

    const { error: insertError } = await supabase
      .from('referrals')
      .insert([
        {
          referrer_id: user.id,
          referred_user: referredUserId,
        },
      ]);

    if (insertError) throw insertError;

    loadReferrals();
  }

  const totalReferrals = referrals.length;
  const rewardedReferrals = referrals.filter((r) => r.rewarded).length;
  const tokensEarned = rewardedReferrals * 50;

  return {
    referrals,
    loading,
    error,
    referralLink,
    totalReferrals,
    rewardedReferrals,
    tokensEarned,
    createReferral,
    refresh: loadReferrals,
  };
}
