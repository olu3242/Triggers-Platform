import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useActivityFeed } from './useActivityFeed';

export function useRealtimeActivity(userId: string | undefined) {
  const { refresh } = useActivityFeed();

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('activity:all')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'activity_feed',
        },
        () => {
          refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refresh]);
}
