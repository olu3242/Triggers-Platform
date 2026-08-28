import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Celebration {
  id: string;
  type: 'milestone' | 'trending' | 'activated' | 'reputation';
  title: string;
  message: string;
  reputation?: number;
  timestamp: Date;
}

export function useCelebrations() {
  const { user } = useAuth();
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('celebrations')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const notification = payload.new as any;

          let type: Celebration['type'] = 'milestone';
          let reputation: number | undefined;

          if (notification.type === 'trigger_activated') {
            type = 'activated';
            reputation = 100;
          } else if (notification.type === 'momentum_milestone') {
            type = 'milestone';
          } else if (notification.message?.includes('trending')) {
            type = 'trending';
            reputation = 10;
          }

          const celebration: Celebration = {
            id: notification.id,
            type,
            title: notification.title,
            message: notification.message,
            reputation,
            timestamp: new Date(notification.created_at),
          };

          setCelebrations((prev) => [...prev, celebration]);

          setTimeout(() => {
            setCelebrations((prev) => prev.filter((c) => c.id !== celebration.id));
          }, 6000);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'activity_feed',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const activity = payload.new as any;

          if (activity.activity_type === 'trending' && activity.metadata?.is_trending) {
            const celebration: Celebration = {
              id: activity.id,
              type: 'trending',
              title: activity.title,
              message: activity.description,
              reputation: activity.metadata?.reputation_earned,
              timestamp: new Date(activity.created_at),
            };

            setCelebrations((prev) => [...prev, celebration]);

            setTimeout(() => {
              setCelebrations((prev) => prev.filter((c) => c.id !== celebration.id));
            }, 6000);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const removeCelebration = (id: string) => {
    setCelebrations((prev) => prev.filter((c) => c.id !== id));
  };

  return { celebrations, removeCelebration };
}
