import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface PrimeTimeEvent {
  id: string;
  idea_id: string;
  scheduled_at: string;
  started_at: string | null;
  ended_at: string | null;
  status: string;
  viewers_count: number;
  builders_interested: number;
  sponsors_viewing: number;
  created_at: string;
}

export interface PrimeTimeEventWithIdea extends PrimeTimeEvent {
  idea?: {
    id: string;
    title: string;
    description: string;
    submitted_by: string;
    category: string;
    conviction_score: number;
  };
}

export function usePrimeTime(ideaId?: string) {
  const [event, setEvent] = useState<PrimeTimeEventWithIdea | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPrimeTimeEvent = async () => {
    if (!ideaId) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('prime_time_events')
        .select(`
          *,
          idea:ideas (
            id,
            title,
            description,
            submitted_by,
            category,
            conviction_score
          )
        `)
        .eq('idea_id', ideaId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setEvent(data);
    } catch (error) {
      console.error('Error fetching prime time event:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTimeUntilStart = (): number => {
    if (!event) return 0;
    const now = new Date().getTime();
    const scheduled = new Date(event.scheduled_at).getTime();
    return Math.max(0, scheduled - now);
  };

  const isLive = (): boolean => {
    if (!event) return false;
    return event.status === 'live';
  };

  const isPending = (): boolean => {
    if (!event) return false;
    return event.status === 'scheduled' && getTimeUntilStart() > 0;
  };

  useEffect(() => {
    if (ideaId) {
      fetchPrimeTimeEvent();
    }
  }, [ideaId]);

  useEffect(() => {
    if (!ideaId) return;

    const channel = supabase
      .channel(`prime_time_${ideaId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'prime_time_events',
          filter: `idea_id=eq.${ideaId}`
        },
        () => {
          fetchPrimeTimeEvent();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [ideaId]);

  return {
    event,
    loading,
    timeUntilStart: getTimeUntilStart(),
    isLive: isLive(),
    isPending: isPending(),
    refetch: fetchPrimeTimeEvent
  };
}

export function useActivePrimeTimeEvents() {
  const [events, setEvents] = useState<PrimeTimeEventWithIdea[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActiveEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('prime_time_events')
        .select(`
          *,
          idea:ideas (
            id,
            title,
            description,
            submitted_by,
            category,
            conviction_score
          )
        `)
        .in('status', ['scheduled', 'live'])
        .order('scheduled_at', { ascending: true });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error('Error fetching active prime time events:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveEvents();

    const channel = supabase
      .channel('prime_time_events_active')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'prime_time_events'
        },
        () => {
          fetchActiveEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    events,
    loading,
    refetch: fetchActiveEvents
  };
}
