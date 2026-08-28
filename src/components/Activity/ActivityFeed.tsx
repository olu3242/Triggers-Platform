import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Activity, Zap, Lightbulb, Users, TrendingUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { LoadingSpinner } from '../shared/LoadingSpinner';

interface ActivityItem {
  id: string;
  type: string;
  entity_id: string | null;
  user_id: string | null;
  message: string;
  metadata: any;
  created_at: string;
}

export function ActivityFeed() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActivities();

    const channel = supabase
      .channel('activity-feed')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'activity_feed',
        },
        (payload) => {
          setActivities((prev) => [payload.new as ActivityItem, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadActivities() {
    try {
      const { data, error } = await supabase
        .from('activity_feed')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error loading activities:', error);
    } finally {
      setLoading(false);
    }
  }

  function getActivityIcon(type: string) {
    switch (type) {
      case 'idea_submitted':
        return <Lightbulb className="h-4 w-4 text-fire" />;
      case 'trigger_activated':
        return <Zap className="h-4 w-4 text-fire" />;
      case 'squad_joined':
        return <Users className="h-4 w-4 text-fire" />;
      case 'funding_received':
        return <TrendingUp className="h-4 w-4 text-fire" />;
      default:
        return <Activity className="h-4 w-4 text-dim" />;
    }
  }

  if (loading) {
    return (
      <div className="bg-steel p-6 rounded-lg">
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="sm" showBrand={false} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-steel p-6 rounded-lg">
      <div className="flex items-center space-x-2 mb-4">
        <Activity className="h-5 w-5 text-fire" />
        <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
          Live Activity
        </h2>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {activities.length > 0 ? (
          activities.map((activity) => (
            <div
              key={activity.id}
              className="bg-charcoal p-3 rounded flex items-start space-x-3 hover:bg-charcoal/80 transition-colors"
            >
              <div className="mt-0.5">{getActivityIcon(activity.type)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-mist font-barlow">{activity.message}</p>
                <p className="text-xs text-dim mt-1 font-mono">
                  {formatDistanceToNow(new Date(activity.created_at), {
                    addSuffix: true,
                  })}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 text-dim">
            <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="font-barlow">No activity yet</p>
            <p className="text-sm mt-2">
              Activity will appear here as users interact with the platform
            </p>
          </div>
        )}
      </div>

      {activities.length > 0 && (
        <div className="mt-4 pt-4 border-t border-steel">
          <p className="text-xs text-dim text-center font-barlow">
            Showing {activities.length} recent activities
          </p>
        </div>
      )}
    </div>
  );
}
