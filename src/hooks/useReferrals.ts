import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { publicUrl } from '../lib/domains';
import type { Database } from '../lib/supabase';
import { getReferralCode } from '../services/growthEngines';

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
    try {
      const code = await getReferralCode();
      setReferralLink(publicUrl(`/join?ref=${encodeURIComponent(code)}`));
    } catch {
      setReferralLink('');
    }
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
    refresh: loadReferrals,
  };
}
