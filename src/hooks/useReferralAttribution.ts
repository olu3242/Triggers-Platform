import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { attributeReferral } from '../services/growthEngines';

const STORAGE_KEY = 'triggers.referral.v1';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredReferral {
  code: string;
  capturedAt: number;
}

export function useReferralAttribution() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('ref');
    if (code?.startsWith('TRG-')) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: code.toUpperCase(), capturedAt: Date.now() }));
    }

    const apply = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!user || !raw) return;
      try {
        const stored = JSON.parse(raw) as StoredReferral;
        if (Date.now() - stored.capturedAt > MAX_AGE_MS) {
          localStorage.removeItem(STORAGE_KEY);
          return;
        }
        const result = await attributeReferral(stored.code);
        if (result.attributed || result.reason === 'self_referral' || result.reason === 'invalid_or_expired') {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch (error) {
        console.error('Referral attribution could not be completed:', error);
      }
    };

    void apply();
    const { data: listener } = supabase.auth.onAuthStateChange(() => void apply());
    return () => listener.subscription.unsubscribe();
  }, []);
}
