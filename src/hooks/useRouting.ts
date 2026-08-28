import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface RoutingRequest {
  id: string;
  trigger_id: string;
  routing_type: string;
  status: string;
  requested_by?: string;
  reviewed_by?: string;
  routing_score: number;
  routing_reason?: string;
  created_at: string;
  reviewed_at?: string;
}

interface RoutingMatch {
  id: string;
  routing_request_id: string;
  partner_id: string;
  match_score: number;
  match_reason?: string;
  status: string;
  contacted_at?: string;
  partner_response: string;
  partner_response_at?: string;
  partner_response_notes?: string;
  outcome_status?: string;
  created_at: string;
}

export function useRouting() {
  const [routingRequests, setRoutingRequests] = useState<RoutingRequest[]>([]);
  const [routingMatches, setRoutingMatches] = useState<RoutingMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRouting = async () => {
    try {
      setLoading(true);
      setError(null);

      const [{ data: requests, error: requestsError }, { data: matches, error: matchesError }] =
        await Promise.all([
          supabase
            .from('routing_requests')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.from('routing_matches').select('*').order('created_at', { ascending: false }),
        ]);

      if (requestsError) throw requestsError;
      if (matchesError) throw matchesError;

      setRoutingRequests(requests || []);
      setRoutingMatches(matches || []);
    } catch (err) {
      console.error('Error loading routing:', err);
      setError(err instanceof Error ? err.message : 'Failed to load routing data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRouting();

    const channel = supabase
      .channel('routing-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'routing_requests',
        },
        () => {
          loadRouting();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'routing_matches',
        },
        () => {
          loadRouting();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    routingRequests,
    routingMatches,
    loading,
    error,
    refresh: loadRouting,
  };
}
