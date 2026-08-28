import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const REQUIRED_POLICY_KEYS = [
  'terms_of_service',
  'community_guidelines',
  'non_violence_disclosure',
  'warranty_disclaimer',
  'lawful_use_only',
];

export function useLegalConsent(userId: string | undefined) {
  const [hasAccepted, setHasAccepted] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setHasAccepted(false);
      setLoading(false);
      return;
    }

    checkConsent();
  }, [userId]);

  const checkConsent = async () => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('legal_policy_acknowledgements')
        .select('policy_key')
        .eq('user_id', userId)
        .in('policy_key', REQUIRED_POLICY_KEYS);

      if (error) throw error;

      const acceptedKeys = new Set(data?.map((a) => a.policy_key) || []);
      const allAccepted = REQUIRED_POLICY_KEYS.every((key) => acceptedKeys.has(key));

      setHasAccepted(allAccepted);
    } catch (error) {
      console.error('Error checking legal consent:', error);
      setHasAccepted(false);
    } finally {
      setLoading(false);
    }
  };

  const refreshConsent = () => {
    setLoading(true);
    checkConsent();
  };

  return { hasAccepted, loading, refreshConsent };
}