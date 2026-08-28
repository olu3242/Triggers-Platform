import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface Partner {
  id: string;
  name: string;
  partner_type: string;
  focus_areas: string[];
  regions: string[];
  countries: string[];
  funding_min: number;
  funding_max: number;
  active: boolean;
  contact_name?: string;
  contact_email?: string;
  owner_user_id?: string;
  website?: string;
  organization_size?: string;
  notes?: string;
  onboarding_status?: string;
  approval_status?: string;
  validation_status?: string;
  approved_at?: string;
  activated_at?: string;
  created_at: string;
}

export function usePartners() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPartners = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('partner_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setPartners(data || []);
    } catch (err) {
      console.error('Error loading partners:', err);
      setError(err instanceof Error ? err.message : 'Failed to load partners');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartners();

    const channel = supabase
      .channel('partners-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'partner_profiles',
        },
        () => {
          loadPartners();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    partners,
    loading,
    error,
    refresh: loadPartners,
  };
}
