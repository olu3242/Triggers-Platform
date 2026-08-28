import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const REQUIRED_POLICY_KEYS = [
  'terms_of_service',
  'community_guidelines',
  'non_violence_disclosure',
  'warranty_disclaimer',
  'lawful_use_only'
];

export function useLegalAcceptance(userId: string | null) {
  const [hasAccepted, setHasAccepted] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setHasAccepted(null);
      setLoading(false);
      return;
    }

    checkLegalAcceptance();
  }, [userId]);

  const checkLegalAcceptance = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('legal_policy_acknowledgements')
        .select('policy_key')
        .eq('user_id', userId)
        .eq('accepted', true);

      if (error) throw error;

      const acceptedKeys = data?.map(item => item.policy_key) || [];
      const allAccepted = REQUIRED_POLICY_KEYS.every(key => acceptedKeys.includes(key));

      setHasAccepted(allAccepted);
    } catch (error) {
      console.error('Error checking legal acceptance:', error);
      setHasAccepted(false);
    } finally {
      setLoading(false);
    }
  };

  const recordAcceptance = async () => {
    await checkLegalAcceptance();
  };

  return {
    hasAccepted,
    loading,
    recordAcceptance,
    checkLegalAcceptance
  };
}
