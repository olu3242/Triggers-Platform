import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export function useRealtimeNotifications(userId: string | undefined) {
  const { refresh } = useNotifications();

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          refresh();

          if ('Notification' in window && Notification.permission === 'granted') {
            const notification = payload.new as any;
            new Notification(notification.title, {
              body: notification.message,
              icon: '/image.png',
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refresh]);
}
